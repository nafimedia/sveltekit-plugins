import {
	db,
	graduationPeriods,
	graduationStudents,
	type GraduationPeriod,
	type GraduationStudent,
	type GraduationScoreEntry
} from '$lib/server/db';
import { eq, and, desc, asc, sql, like, or, isNotNull } from 'drizzle-orm';
import { logActivity } from '$lib/server/logger';
import { sanitizeCsvCell } from '$lib/server/utils/security';
import type { RequestEvent } from '@sveltejs/kit';
import crypto from 'crypto';
import QRCode from 'qrcode';

export type GraduationStatus = 'passed' | 'conditional' | 'failed' | 'pending';

export interface GraduationAdminFilters {
	page?: number;
	limit?: number;
	periodId?: string;
	status?: GraduationStatus | 'all';
	className?: string;
	search?: string;
}

export interface GraduationPeriodInput {
	title: string;
	academicYear: string;
	letterNumberPrefix?: string;
	schoolName?: string;
	schoolAddress?: string;
	principalName?: string;
	principalNip?: string;
	issueCity?: string;
	issueDate?: string;
	releaseAt: string | Date;
	isActive?: boolean;
	isPublished?: boolean;
	announcementNote?: string;
}

export interface GraduationStudentInput {
	periodId: string;
	nisn: string;
	nis?: string;
	examNumber?: string;
	fullName: string;
	birthPlace?: string;
	birthDate: string;
	className?: string;
	major?: string;
	parentName?: string;
	averageScore?: number | null;
	scoresJson?: GraduationScoreEntry[];
	status?: GraduationStatus;
	sklNumber?: string;
	notes?: string;
}

export interface PeriodWithStats extends GraduationPeriod {
	studentCount: number;
	passedCount: number;
	openedCount: number;
}

export interface StudentWithPeriod extends GraduationStudent {
	periodTitle: string;
	academicYear: string;
}

const VALID_STATUSES = new Set<GraduationStatus>(['passed', 'conditional', 'failed', 'pending']);

const GRADUATION_DDL_STATEMENTS = [
	`CREATE TABLE IF NOT EXISTS \`graduation_periods\` (
		\`id\` varchar(36) NOT NULL,
		\`tenant_id\` varchar(36) NOT NULL,
		\`title\` varchar(180) NOT NULL,
		\`academic_year\` varchar(30) NOT NULL,
		\`letter_number_prefix\` varchar(100),
		\`school_name\` varchar(200),
		\`school_address\` text,
		\`principal_name\` varchar(180),
		\`principal_nip\` varchar(60),
		\`issue_city\` varchar(100),
		\`issue_date\` date,
		\`release_at\` timestamp NOT NULL,
		\`is_active\` boolean NOT NULL DEFAULT true,
		\`is_published\` boolean NOT NULL DEFAULT false,
		\`announcement_note\` text,
		\`created_at\` timestamp NOT NULL DEFAULT (now()),
		\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
		CONSTRAINT \`graduation_periods_id\` PRIMARY KEY(\`id\`),
		CONSTRAINT \`graduation_periods_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
		INDEX \`graduation_periods_tenant_idx\` (\`tenant_id\`)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

	`CREATE TABLE IF NOT EXISTS \`graduation_students\` (
		\`id\` varchar(36) NOT NULL,
		\`tenant_id\` varchar(36) NOT NULL,
		\`period_id\` varchar(36) NOT NULL,
		\`nisn\` varchar(20) NOT NULL,
		\`nis\` varchar(30),
		\`exam_number\` varchar(50),
		\`full_name\` varchar(200) NOT NULL,
		\`birth_place\` varchar(100),
		\`birth_date\` date NOT NULL,
		\`class_name\` varchar(60),
		\`major\` varchar(100),
		\`parent_name\` varchar(200),
		\`average_score\` double,
		\`scores_json\` json,
		\`status\` enum('passed','conditional','failed','pending') NOT NULL DEFAULT 'pending',
		\`skl_number\` varchar(100),
		\`verification_code\` varchar(40) NOT NULL,
		\`notes\` text,
		\`checked_at\` timestamp NULL,
		\`created_at\` timestamp NOT NULL DEFAULT (now()),
		\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
		CONSTRAINT \`graduation_students_id\` PRIMARY KEY(\`id\`),
		CONSTRAINT \`graduation_students_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
		CONSTRAINT \`graduation_students_period_fk\` FOREIGN KEY (\`period_id\`) REFERENCES \`graduation_periods\`(\`id\`) ON DELETE CASCADE,
		UNIQUE INDEX \`graduation_students_verify_uq\` (\`tenant_id\`, \`verification_code\`),
		UNIQUE INDEX \`graduation_students_period_nisn_uq\` (\`tenant_id\`, \`period_id\`, \`nisn\`),
		INDEX \`graduation_students_period_idx\` (\`tenant_id\`, \`period_id\`)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
];

let tablesEnsured = false;

function normalizeDateString(raw: string): string | null {
	const trimmed = (raw || '').trim();
	if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

	const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
	if (dmyMatch) {
		const dd = dmyMatch[1].padStart(2, '0');
		const mm = dmyMatch[2].padStart(2, '0');
		const yyyy = dmyMatch[3];
		return `${yyyy}-${mm}-${dd}`;
	}

	return null;
}

function parseCsvLine(line: string, delimiter: string): string[] {
	const result: string[] = [];
	let current = '';
	let inQuotes = false;

	for (let i = 0; i < line.length; i++) {
		const ch = line[i];
		if (ch === '"') {
			if (inQuotes && line[i + 1] === '"') {
				current += '"';
				i++;
			} else {
				inQuotes = !inQuotes;
			}
		} else if (ch === delimiter && !inQuotes) {
			result.push(current.trim());
			current = '';
		} else {
			current += ch;
		}
	}
	result.push(current.trim());
	return result;
}

function normalizeStatusInput(raw: string): GraduationStatus {
	const v = (raw || '').trim().toLowerCase();
	if (v === 'passed' || v === 'lulus') return 'passed';
	if (v === 'conditional' || v === 'lulus bersyarat' || v === 'bersyarat') return 'conditional';
	if (v === 'failed' || v === 'tidak lulus') return 'failed';
	return 'pending';
}

async function generateUniqueVerificationCode(tenantId: string): Promise<string> {
	const year = new Date().getFullYear();
	for (let attempt = 0; attempt < 15; attempt++) {
		const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
		const code = `SKL-${year}-${rand}`;
		const [existing] = await db
			.select({ id: graduationStudents.id })
			.from(graduationStudents)
			.where(
				and(
					eq(graduationStudents.tenantId, tenantId),
					eq(graduationStudents.verificationCode, code)
				)
			)
			.limit(1);
		if (!existing) return code;
	}
	return `SKL-${year}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export function parseScoresTextarea(raw: string): GraduationScoreEntry[] {
	const lines = (raw || '')
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter(Boolean);

	const scores: GraduationScoreEntry[] = [];
	for (const line of lines) {
		const sepIdx = line.lastIndexOf(':') !== -1 ? line.lastIndexOf(':') : line.lastIndexOf('=');
		if (sepIdx <= 0) continue;
		const subject = line.slice(0, sepIdx).trim();
		const numStr = line.slice(sepIdx + 1).trim().replace(',', '.');
		const score = Number(numStr);
		if (subject && !Number.isNaN(score)) {
			scores.push({ subject, score });
		}
	}
	return scores;
}

export const graduationService = {
	async installPluginTables(): Promise<void> {
		for (const stmt of GRADUATION_DDL_STATEMENTS) {
			await db.execute(sql.raw(stmt));
		}
		tablesEnsured = true;
	},

	async autoEnsureTables(): Promise<void> {
		if (tablesEnsured) return;
		await this.installPluginTables();
	},

	async uninstallPluginTables(purgeData = false): Promise<void> {
		if (!purgeData) return;
		await db.execute(sql.raw('DROP TABLE IF EXISTS `graduation_students`;'));
		await db.execute(sql.raw('DROP TABLE IF EXISTS `graduation_periods`;'));
		tablesEnsured = false;
	},

	/**
	 * Public portal state (no student records exposed before verified lookup)
	 */
	async getPublicPortalInfo(tenantId: string): Promise<{
		period: GraduationPeriod | null;
		serverNow: string;
		isOpen: boolean;
		reason: 'no_period' | 'unpublished' | 'countdown' | 'open';
	}> {
		await this.autoEnsureTables();

		const [period] = await db
			.select()
			.from(graduationPeriods)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.isActive, true)))
			.orderBy(desc(graduationPeriods.createdAt))
			.limit(1);

		const nowMs = Date.now();
		const serverNow = new Date(nowMs).toISOString();

		if (!period) {
			return { period: null, serverNow, isOpen: false, reason: 'no_period' };
		}

		if (!period.isPublished) {
			return { period, serverNow, isOpen: false, reason: 'unpublished' };
		}

		const releaseMs = new Date(period.releaseAt).getTime();
		if (nowMs < releaseMs) {
			return { period, serverNow, isOpen: false, reason: 'countdown' };
		}

		return { period, serverNow, isOpen: true, reason: 'open' };
	},

	/**
	 * Public student lookup by NISN + Birth Date, generates SKL verification QR code
	 */
	async lookupStudentResult(
		tenantId: string,
		nisnRaw: string,
		birthDateRaw: string,
		origin: string
	): Promise<{
		found: boolean;
		locked: boolean;
		error?: string;
		student?: GraduationStudent;
		period?: GraduationPeriod;
		verifyUrl?: string;
		qrDataUrl?: string;
	}> {
		await this.autoEnsureTables();

		const portal = await this.getPublicPortalInfo(tenantId);
		if (!portal.period) {
			return {
				found: false,
				locked: true,
				error: 'Belum ada periode kelulusan aktif pada portal ini.'
			};
		}

		if (!portal.isOpen) {
			return {
				found: false,
				locked: true,
				error: 'Pengumuman kelulusan belum dibuka. Silakan tunggu jadwal rilis resmi.'
			};
		}

		const nisn = nisnRaw.replace(/\s+/g, '').trim();
		const birthDate = normalizeDateString(birthDateRaw);
		if (!nisn || !birthDate) {
			return {
				found: false,
				locked: false,
				error: 'NISN dan tanggal lahir wajib diisi dengan benar.'
			};
		}

		const [student] = await db
			.select()
			.from(graduationStudents)
			.where(
				and(
					eq(graduationStudents.tenantId, tenantId),
					eq(graduationStudents.periodId, portal.period.id),
					eq(graduationStudents.nisn, nisn),
					eq(graduationStudents.birthDate, birthDate)
				)
			)
			.limit(1);

		if (!student) {
			return { found: false, locked: false };
		}

		const now = new Date();
		await db
			.update(graduationStudents)
			.set({ checkedAt: student.checkedAt || now, updatedAt: now })
			.where(and(eq(graduationStudents.tenantId, tenantId), eq(graduationStudents.id, student.id)));

		const cleanOrigin = origin.replace(/\/+$/, '');
		const verifyUrl = `${cleanOrigin}/kelulusan/verifikasi/${encodeURIComponent(student.verificationCode)}`;
		const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
			width: 150,
			margin: 1
		});

		return {
			found: true,
			locked: false,
			student: { ...student, checkedAt: student.checkedAt || now },
			period: portal.period,
			verifyUrl,
			qrDataUrl
		};
	},

	/**
	 * Public SKL QR authenticity verification
	 */
	async verifySklByCode(
		tenantId: string,
		codeRaw: string
	): Promise<{
		valid: boolean;
		student?: GraduationStudent;
		period?: GraduationPeriod;
	}> {
		await this.autoEnsureTables();

		const code = codeRaw.trim();
		if (!code) return { valid: false };

		const [student] = await db
			.select()
			.from(graduationStudents)
			.where(
				and(
					eq(graduationStudents.tenantId, tenantId),
					eq(graduationStudents.verificationCode, code)
				)
			)
			.limit(1);

		if (!student) return { valid: false };

		const [period] = await db
			.select()
			.from(graduationPeriods)
			.where(
				and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, student.periodId))
			)
			.limit(1);

		if (!period || !period.isPublished || Date.now() < new Date(period.releaseAt).getTime()) {
			return { valid: false };
		}

		return { valid: true, student, period };
	},

	/**
	 * Admin overview: real KPIs, periods, paginated students
	 */
	async getAdminOverview(tenantId: string, filters: GraduationAdminFilters = {}) {
		await this.autoEnsureTables();

		const page = Math.max(1, filters.page || 1);
		const limit = Math.min(100, Math.max(5, filters.limit || 20));
		const offset = (page - 1) * limit;

		const periods = await db
			.select()
			.from(graduationPeriods)
			.where(eq(graduationPeriods.tenantId, tenantId))
			.orderBy(desc(graduationPeriods.createdAt));

		const statsRows = await db
			.select({
				periodId: graduationStudents.periodId,
				status: graduationStudents.status,
				total: sql<number>`count(*)`,
				openedTotal: sql<number>`sum(case when ${isNotNull(graduationStudents.checkedAt)} then 1 else 0 end)`
			})
			.from(graduationStudents)
			.where(eq(graduationStudents.tenantId, tenantId))
			.groupBy(graduationStudents.periodId, graduationStudents.status);

		const kpi = {
			total: 0,
			passed: 0,
			pending: 0,
			opened: 0
		};

		const periodStatsMap = new Map<
			string,
			{ total: number; passed: number; opened: number }
		>();

		for (const row of statsRows) {
			const c = Number(row.total) || 0;
			const o = Number(row.openedTotal) || 0;
			kpi.total += c;
			kpi.opened += o;
			if (row.status === 'passed' || row.status === 'conditional') kpi.passed += c;
			if (row.status === 'pending') kpi.pending += c;

			const ps = periodStatsMap.get(row.periodId) || { total: 0, passed: 0, opened: 0 };
			ps.total += c;
			ps.opened += o;
			if (row.status === 'passed' || row.status === 'conditional') ps.passed += c;
			periodStatsMap.set(row.periodId, ps);
		}

		const periodsWithStats: PeriodWithStats[] = periods.map((p) => {
			const ps = periodStatsMap.get(p.id) || { total: 0, passed: 0, opened: 0 };
			return {
				...p,
				studentCount: ps.total,
				passedCount: ps.passed,
				openedCount: ps.opened
			};
		});

		const conditions = [eq(graduationStudents.tenantId, tenantId)];
		if (filters.periodId && filters.periodId !== 'all') {
			conditions.push(eq(graduationStudents.periodId, filters.periodId));
		}
		if (filters.status && filters.status !== 'all' && VALID_STATUSES.has(filters.status)) {
			conditions.push(eq(graduationStudents.status, filters.status));
		}
		if (filters.className && filters.className !== 'all') {
			conditions.push(eq(graduationStudents.className, filters.className));
		}
		if (filters.search && filters.search.trim().length > 0) {
			const q = `%${filters.search.trim()}%`;
			conditions.push(
				or(
					like(graduationStudents.fullName, q),
					like(graduationStudents.nisn, q),
					like(graduationStudents.examNumber, q),
					like(graduationStudents.sklNumber, q)
				)!
			);
		}

		const whereClause = and(...conditions);

		const [{ count: filteredCount }] = await db
			.select({ count: sql<number>`count(*)` })
			.from(graduationStudents)
			.where(whereClause);

		const rows = await db
			.select()
			.from(graduationStudents)
			.where(whereClause)
			.orderBy(asc(graduationStudents.className), asc(graduationStudents.fullName))
			.limit(limit)
			.offset(offset);

		const classRows = await db
			.selectDistinct({ className: graduationStudents.className })
			.from(graduationStudents)
			.where(eq(graduationStudents.tenantId, tenantId));

		const periodMap = new Map(periods.map((p) => [p.id, p]));
		const students: StudentWithPeriod[] = rows.map((r) => {
			const period = periodMap.get(r.periodId);
			return {
				...r,
				periodTitle: period?.title || '-',
				academicYear: period?.academicYear || '-'
			};
		});

		return {
			kpi,
			periods: periodsWithStats,
			students,
			availableClasses: classRows
				.map((r) => r.className)
				.filter((c): c is string => Boolean(c && c.trim()))
				.sort(),
			pagination: {
				page,
				limit,
				total: Number(filteredCount) || 0,
				totalPages: Math.max(1, Math.ceil((Number(filteredCount) || 0) / limit))
			}
		};
	},

	async createPeriod(
		tenantId: string,
		input: GraduationPeriodInput,
		userId: string,
		event?: RequestEvent
	): Promise<GraduationPeriod> {
		await this.autoEnsureTables();

		const id = crypto.randomUUID();
		const now = new Date();
		const releaseDate =
			input.releaseAt instanceof Date ? input.releaseAt : new Date(input.releaseAt);

		await db.insert(graduationPeriods).values({
			id,
			tenantId,
			title: input.title.trim(),
			academicYear: input.academicYear.trim(),
			letterNumberPrefix: input.letterNumberPrefix?.trim() || null,
			schoolName: input.schoolName?.trim() || null,
			schoolAddress: input.schoolAddress?.trim() || null,
			principalName: input.principalName?.trim() || null,
			principalNip: input.principalNip?.trim() || null,
			issueCity: input.issueCity?.trim() || null,
			issueDate: input.issueDate?.trim() || null,
			releaseAt: Number.isNaN(releaseDate.getTime()) ? now : releaseDate,
			isActive: input.isActive ?? true,
			isPublished: input.isPublished ?? false,
			announcementNote: input.announcementNote?.trim() || null,
			createdAt: now,
			updatedAt: now
		});

		await logActivity({
			userId,
			tenantId,
			action: 'graduation.period_create',
			entity: 'graduation_periods',
			details: `Membuat periode kelulusan: ${input.title} (${input.academicYear})`,
			event
		});

		const [created] = await db
			.select()
			.from(graduationPeriods)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, id)))
			.limit(1);

		return created;
	},

	async updatePeriod(
		tenantId: string,
		periodId: string,
		input: Partial<GraduationPeriodInput>,
		userId: string,
		event?: RequestEvent
	): Promise<GraduationPeriod | null> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(graduationPeriods)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, periodId)))
			.limit(1);

		if (!existing) return null;

		const updates: Partial<typeof graduationPeriods.$inferInsert> = {
			updatedAt: new Date()
		};

		if (input.title !== undefined) updates.title = input.title.trim();
		if (input.academicYear !== undefined) updates.academicYear = input.academicYear.trim();
		if (input.letterNumberPrefix !== undefined) {
			updates.letterNumberPrefix = input.letterNumberPrefix.trim() || null;
		}
		if (input.schoolName !== undefined) updates.schoolName = input.schoolName.trim() || null;
		if (input.schoolAddress !== undefined) {
			updates.schoolAddress = input.schoolAddress.trim() || null;
		}
		if (input.principalName !== undefined) {
			updates.principalName = input.principalName.trim() || null;
		}
		if (input.principalNip !== undefined) updates.principalNip = input.principalNip.trim() || null;
		if (input.issueCity !== undefined) updates.issueCity = input.issueCity.trim() || null;
		if (input.issueDate !== undefined) updates.issueDate = input.issueDate.trim() || null;
		if (input.releaseAt !== undefined) {
			const parsed =
				input.releaseAt instanceof Date ? input.releaseAt : new Date(input.releaseAt);
			if (!Number.isNaN(parsed.getTime())) updates.releaseAt = parsed;
		}
		if (input.isActive !== undefined) updates.isActive = input.isActive;
		if (input.isPublished !== undefined) updates.isPublished = input.isPublished;
		if (input.announcementNote !== undefined) {
			updates.announcementNote = input.announcementNote.trim() || null;
		}

		await db
			.update(graduationPeriods)
			.set(updates)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, periodId)));

		await logActivity({
			userId,
			tenantId,
			action: 'graduation.period_update',
			entity: 'graduation_periods',
			details: `Memperbarui periode kelulusan: ${updates.title || existing.title}`,
			event
		});

		const [updated] = await db
			.select()
			.from(graduationPeriods)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, periodId)))
			.limit(1);

		return updated || null;
	},

	async togglePeriodField(
		tenantId: string,
		periodId: string,
		field: 'isActive' | 'isPublished',
		userId: string,
		event?: RequestEvent
	): Promise<GraduationPeriod | null> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(graduationPeriods)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, periodId)))
			.limit(1);

		if (!existing) return null;

		const nextVal = field === 'isActive' ? !existing.isActive : !existing.isPublished;

		await db
			.update(graduationPeriods)
			.set({
				[field]: nextVal,
				updatedAt: new Date()
			})
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, periodId)));

		await logActivity({
			userId,
			tenantId,
			action: field === 'isActive' ? 'graduation.period_toggle_active' : 'graduation.period_toggle_publish',
			entity: 'graduation_periods',
			details: `Mengubah ${field} periode ${existing.title} menjadi ${nextVal ? 'Aktif/Terbit' : 'Nonaktif/Tersembunyi'}`,
			event
		});

		const [updated] = await db
			.select()
			.from(graduationPeriods)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, periodId)))
			.limit(1);

		return updated || null;
	},

	async deletePeriod(
		tenantId: string,
		periodId: string,
		userId: string,
		event?: RequestEvent
	): Promise<boolean> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(graduationPeriods)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, periodId)))
			.limit(1);

		if (!existing) return false;

		await db
			.delete(graduationPeriods)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, periodId)));

		await logActivity({
			userId,
			tenantId,
			action: 'graduation.period_delete',
			entity: 'graduation_periods',
			details: `Menghapus periode kelulusan: ${existing.title}`,
			event
		});

		return true;
	},

	async createStudent(
		tenantId: string,
		input: GraduationStudentInput,
		userId: string,
		event?: RequestEvent
	): Promise<{ success: boolean; error?: string; student?: GraduationStudent }> {
		await this.autoEnsureTables();

		const [period] = await db
			.select()
			.from(graduationPeriods)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, input.periodId)))
			.limit(1);

		if (!period) {
			return { success: false, error: 'Periode kelulusan tidak ditemukan.' };
		}

		const nisn = input.nisn.replace(/\s+/g, '').trim();
		const fullName = input.fullName.trim();
		const birthDate = normalizeDateString(input.birthDate);
		if (!nisn || !fullName || !birthDate) {
			return { success: false, error: 'NISN, nama lengkap, dan tanggal lahir wajib diisi.' };
		}

		const [duplicate] = await db
			.select({ id: graduationStudents.id })
			.from(graduationStudents)
			.where(
				and(
					eq(graduationStudents.tenantId, tenantId),
					eq(graduationStudents.periodId, period.id),
					eq(graduationStudents.nisn, nisn)
				)
			)
			.limit(1);

		if (duplicate) {
			return {
				success: false,
				error: `Siswa dengan NISN ${nisn} sudah terdaftar pada periode ${period.title}.`
			};
		}

		const id = crypto.randomUUID();
		const verificationCode = await generateUniqueVerificationCode(tenantId);
		const status: GraduationStatus =
			input.status && VALID_STATUSES.has(input.status) ? input.status : 'pending';
		const now = new Date();

		await db.insert(graduationStudents).values({
			id,
			tenantId,
			periodId: period.id,
			nisn,
			nis: input.nis?.trim() || null,
			examNumber: input.examNumber?.trim() || null,
			fullName,
			birthPlace: input.birthPlace?.trim() || null,
			birthDate,
			className: input.className?.trim() || null,
			major: input.major?.trim() || null,
			parentName: input.parentName?.trim() || null,
			averageScore:
				typeof input.averageScore === 'number' && !Number.isNaN(input.averageScore)
					? input.averageScore
					: null,
			scoresJson: input.scoresJson && input.scoresJson.length > 0 ? input.scoresJson : null,
			status,
			sklNumber: input.sklNumber?.trim() || null,
			verificationCode,
			notes: input.notes?.trim() || null,
			createdAt: now,
			updatedAt: now
		});

		await logActivity({
			userId,
			tenantId,
			action: 'graduation.student_create',
			entity: 'graduation_students',
			details: `Menambahkan data kelulusan ${fullName} (NISN ${nisn}) status ${status}`,
			event
		});

		const [created] = await db
			.select()
			.from(graduationStudents)
			.where(and(eq(graduationStudents.tenantId, tenantId), eq(graduationStudents.id, id)))
			.limit(1);

		return { success: true, student: created };
	},

	async updateStudent(
		tenantId: string,
		studentId: string,
		input: Partial<GraduationStudentInput>,
		userId: string,
		event?: RequestEvent
	): Promise<{ success: boolean; error?: string; student?: GraduationStudent }> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(graduationStudents)
			.where(and(eq(graduationStudents.tenantId, tenantId), eq(graduationStudents.id, studentId)))
			.limit(1);

		if (!existing) {
			return { success: false, error: 'Data siswa tidak ditemukan.' };
		}

		const updates: Partial<typeof graduationStudents.$inferInsert> = {
			updatedAt: new Date()
		};

		if (input.nisn !== undefined) updates.nisn = input.nisn.replace(/\s+/g, '').trim();
		if (input.nis !== undefined) updates.nis = input.nis.trim() || null;
		if (input.examNumber !== undefined) updates.examNumber = input.examNumber.trim() || null;
		if (input.fullName !== undefined) updates.fullName = input.fullName.trim();
		if (input.birthPlace !== undefined) updates.birthPlace = input.birthPlace.trim() || null;
		if (input.birthDate !== undefined) {
			const bd = normalizeDateString(input.birthDate);
			if (bd) updates.birthDate = bd;
		}
		if (input.className !== undefined) updates.className = input.className.trim() || null;
		if (input.major !== undefined) updates.major = input.major.trim() || null;
		if (input.parentName !== undefined) updates.parentName = input.parentName.trim() || null;
		if (input.averageScore !== undefined) {
			updates.averageScore =
				typeof input.averageScore === 'number' && !Number.isNaN(input.averageScore)
					? input.averageScore
					: null;
		}
		if (input.scoresJson !== undefined) {
			updates.scoresJson = input.scoresJson.length > 0 ? input.scoresJson : null;
		}
		if (input.status !== undefined && VALID_STATUSES.has(input.status)) {
			updates.status = input.status;
		}
		if (input.sklNumber !== undefined) updates.sklNumber = input.sklNumber.trim() || null;
		if (input.notes !== undefined) updates.notes = input.notes.trim() || null;

		await db
			.update(graduationStudents)
			.set(updates)
			.where(and(eq(graduationStudents.tenantId, tenantId), eq(graduationStudents.id, studentId)));

		await logActivity({
			userId,
			tenantId,
			action: 'graduation.student_update',
			entity: 'graduation_students',
			details: `Memperbarui data kelulusan ${updates.fullName || existing.fullName} (NISN ${updates.nisn || existing.nisn})`,
			event
		});

		const [updated] = await db
			.select()
			.from(graduationStudents)
			.where(and(eq(graduationStudents.tenantId, tenantId), eq(graduationStudents.id, studentId)))
			.limit(1);

		return { success: true, student: updated };
	},

	async deleteStudent(
		tenantId: string,
		studentId: string,
		userId: string,
		event?: RequestEvent
	): Promise<boolean> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(graduationStudents)
			.where(and(eq(graduationStudents.tenantId, tenantId), eq(graduationStudents.id, studentId)))
			.limit(1);

		if (!existing) return false;

		await db
			.delete(graduationStudents)
			.where(and(eq(graduationStudents.tenantId, tenantId), eq(graduationStudents.id, studentId)));

		await logActivity({
			userId,
			tenantId,
			action: 'graduation.student_delete',
			entity: 'graduation_students',
			details: `Menghapus data kelulusan ${existing.fullName} (NISN ${existing.nisn})`,
			event
		});

		return true;
	},

	/**
	 * Bulk CSV Import (supports ',' or ';' delimiter)
	 */
	async bulkImportCsv(
		tenantId: string,
		periodId: string,
		csvText: string,
		userId: string,
		event?: RequestEvent
	): Promise<{
		success: boolean;
		imported: number;
		skipped: number;
		error?: string;
	}> {
		await this.autoEnsureTables();

		const [period] = await db
			.select()
			.from(graduationPeriods)
			.where(and(eq(graduationPeriods.tenantId, tenantId), eq(graduationPeriods.id, periodId)))
			.limit(1);

		if (!period) {
			return { success: false, imported: 0, skipped: 0, error: 'Periode kelulusan tidak ditemukan.' };
		}

		const lines = csvText
			.replace(/^\uFEFF/, '')
			.split(/\r?\n/)
			.map((l) => l.trim())
			.filter(Boolean);

		if (lines.length < 2) {
			return {
				success: false,
				imported: 0,
				skipped: 0,
				error: 'Berkas CSV kosong atau hanya berisi header.'
			};
		}

		const firstLine = lines[0];
		const delimiter =
			(firstLine.match(/;/g)?.length || 0) > (firstLine.match(/,/g)?.length || 0) ? ';' : ',';
		const headers = parseCsvLine(firstLine, delimiter).map((h) =>
			h.toLowerCase().replace(/[^a-z0-9_]/g, '_')
		);

		const findIdx = (...candidates: string[]) =>
			headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

		const idxNisn = findIdx('nisn');
		const idxName = findIdx('full_name', 'nama_lengkap', 'nama');
		const idxBirthDate = findIdx('birth_date', 'tanggal_lahir', 'tgl_lahir');

		if (idxNisn === -1 || idxName === -1 || idxBirthDate === -1) {
			return {
				success: false,
				imported: 0,
				skipped: 0,
				error: 'Header CSV wajib memiliki kolom: nisn, nama_lengkap, dan tanggal_lahir (YYYY-MM-DD).'
			};
		}

		const idxNis = findIdx('nis');
		const idxExam = findIdx('exam_number', 'no_ujian', 'nomor_ujian', 'no_peserta');
		const idxBirthPlace = findIdx('birth_place', 'tempat_lahir');
		const idxClass = findIdx('class_name', 'kelas');
		const idxMajor = findIdx('major', 'jurusan', 'program');
		const idxParent = findIdx('parent_name', 'nama_ortu', 'orang_tua', 'wali');
		const idxAvg = findIdx('average_score', 'rata_rata', 'nilai');
		const idxStatus = findIdx('status', 'keterangan');
		const idxSklNum = findIdx('skl_number', 'no_skl', 'nomor_skl');

		const existingRows = await db
			.select({ nisn: graduationStudents.nisn })
			.from(graduationStudents)
			.where(
				and(eq(graduationStudents.tenantId, tenantId), eq(graduationStudents.periodId, period.id))
			);
		const existingNisns = new Set(existingRows.map((r) => r.nisn));

		let imported = 0;
		let skipped = 0;
		const now = new Date();

		for (let i = 1; i < lines.length; i++) {
			const cols = parseCsvLine(lines[i], delimiter);
			const nisn = (cols[idxNisn] || '').replace(/\s+/g, '').trim();
			const fullName = (cols[idxName] || '').trim();
			const birthDate = normalizeDateString(cols[idxBirthDate] || '');

			if (!nisn || !fullName || !birthDate || existingNisns.has(nisn)) {
				skipped++;
				continue;
			}

			const avgStr = idxAvg !== -1 ? (cols[idxAvg] || '').replace(',', '.').trim() : '';
			const avgNum = avgStr ? Number(avgStr) : null;
			const status = idxStatus !== -1 ? normalizeStatusInput(cols[idxStatus] || '') : 'pending';
			const verificationCode = await generateUniqueVerificationCode(tenantId);

			await db.insert(graduationStudents).values({
				id: crypto.randomUUID(),
				tenantId,
				periodId: period.id,
				nisn,
				nis: idxNis !== -1 ? cols[idxNis]?.trim() || null : null,
				examNumber: idxExam !== -1 ? cols[idxExam]?.trim() || null : null,
				fullName,
				birthPlace: idxBirthPlace !== -1 ? cols[idxBirthPlace]?.trim() || null : null,
				birthDate,
				className: idxClass !== -1 ? cols[idxClass]?.trim() || null : null,
				major: idxMajor !== -1 ? cols[idxMajor]?.trim() || null : null,
				parentName: idxParent !== -1 ? cols[idxParent]?.trim() || null : null,
				averageScore: avgNum !== null && !Number.isNaN(avgNum) ? avgNum : null,
				status,
				sklNumber: idxSklNum !== -1 ? cols[idxSklNum]?.trim() || null : null,
				verificationCode,
				createdAt: now,
				updatedAt: now
			});

			existingNisns.add(nisn);
			imported++;
		}

		await logActivity({
			userId,
			tenantId,
			action: 'graduation.import_csv',
			entity: 'graduation_students',
			details: `Impor CSV kelulusan ke ${period.title}: ${imported} berhasil, ${skipped} dilewati`,
			event
		});

		return { success: true, imported, skipped };
	},

	async exportStudentsCsv(
		tenantId: string,
		filters: Omit<GraduationAdminFilters, 'page' | 'limit'> = {},
		userId?: string,
		event?: RequestEvent
	): Promise<string> {
		await this.autoEnsureTables();

		const periods = await db
			.select()
			.from(graduationPeriods)
			.where(eq(graduationPeriods.tenantId, tenantId));
		const periodMap = new Map(periods.map((p) => [p.id, p]));

		const conditions = [eq(graduationStudents.tenantId, tenantId)];
		if (filters.periodId && filters.periodId !== 'all') {
			conditions.push(eq(graduationStudents.periodId, filters.periodId));
		}
		if (filters.status && filters.status !== 'all' && VALID_STATUSES.has(filters.status)) {
			conditions.push(eq(graduationStudents.status, filters.status));
		}
		if (filters.className && filters.className !== 'all') {
			conditions.push(eq(graduationStudents.className, filters.className));
		}
		if (filters.search && filters.search.trim().length > 0) {
			const q = `%${filters.search.trim()}%`;
			conditions.push(
				or(
					like(graduationStudents.fullName, q),
					like(graduationStudents.nisn, q),
					like(graduationStudents.examNumber, q),
					like(graduationStudents.sklNumber, q)
				)!
			);
		}

		const rows = await db
			.select()
			.from(graduationStudents)
			.where(and(...conditions))
			.orderBy(asc(graduationStudents.className), asc(graduationStudents.fullName));

		const headers = [
			'NISN',
			'NIS',
			'No Ujian',
			'Nama Lengkap',
			'Tempat Lahir',
			'Tanggal Lahir',
			'Kelas',
			'Jurusan',
			'Nama Orang Tua',
			'Rata-rata Nilai',
			'Status Kelulusan',
			'Nomor SKL',
			'Kode Verifikasi',
			'Periode',
			'Waktu Dibuka'
		];

		const csvRows = [headers.map((h) => sanitizeCsvCell(h)).join(',')];
		for (const row of rows) {
			const period = periodMap.get(row.periodId);
			csvRows.push(
				[
					row.nisn,
					row.nis || '',
					row.examNumber || '',
					row.fullName,
					row.birthPlace || '',
					row.birthDate,
					row.className || '',
					row.major || '',
					row.parentName || '',
					row.averageScore ?? '',
					row.status,
					row.sklNumber || '',
					row.verificationCode,
					period?.title || '-',
					row.checkedAt ? row.checkedAt.toISOString() : ''
				]
					.map((v) => sanitizeCsvCell(v))
					.join(',')
			);
		}

		if (userId) {
			await logActivity({
				userId,
				tenantId,
				action: 'graduation.export_csv',
				entity: 'graduation_students',
				details: `Mengekspor ${rows.length} data kelulusan ke CSV`,
				event
			});
		}

		return csvRows.join('\r\n');
	}
};
