import {
	db,
	ppdbWaves,
	ppdbApplicants,
	ppdbDocuments,
	users,
	type PpdbWave,
	type PpdbApplicant,
	type PpdbDocument
} from '$lib/server/db';
import { eq, and, desc, asc, sql, like, or, inArray } from 'drizzle-orm';
import { logActivity } from '$lib/server/logger';
import { sendNotification } from '$lib/server/notifications';
import { storage } from '$lib/server/storage';
import { isValidImageBuffer, sanitizeCsvCell } from '$lib/server/utils/security';
import type { RequestEvent } from '@sveltejs/kit';
import crypto from 'crypto';

export type PpdbDocType = 'kk' | 'akta' | 'rapor' | 'ijazah' | 'foto' | 'sertifikat';
export type PpdbApplicantStatus = 'submitted' | 'verified' | 'accepted' | 'waitlisted' | 'rejected';
export type PpdbDocVerificationStatus = 'pending' | 'valid' | 'invalid';

export interface UploadedPpdbDocInput {
	docType: PpdbDocType;
	fileName: string;
	fileUrl: string;
	mimeType: string;
	fileSize: number;
}

export interface SubmitRegistrationInput {
	waveId: string;
	track: string;
	program: string;
	fullName: string;
	nisn: string;
	nik?: string;
	gender: 'L' | 'P';
	birthPlace?: string;
	birthDate?: string;
	originSchool?: string;
	averageScore?: number | null;
	parentName: string;
	parentPhone: string;
	email?: string;
	address: string;
	documents?: UploadedPpdbDocInput[];
}

export interface PpdbAdminFilters {
	page?: number;
	limit?: number;
	waveId?: string;
	status?: PpdbApplicantStatus | 'all';
	track?: string;
	search?: string;
}

export interface WaveInput {
	name: string;
	academicYear: string;
	tracks: string[];
	programs: string[];
	quota: number;
	startDate: string;
	endDate: string;
	isActive?: boolean;
	announcementOpen?: boolean;
	notes?: string;
}

export interface WaveWithStats extends PpdbWave {
	applicantCount: number;
	acceptedCount: number;
	verifiedCount: number;
	remainingQuota: number;
	isWithinSchedule: boolean;
}

export interface ApplicantWithRelations extends PpdbApplicant {
	waveName: string;
	academicYear: string;
	documents: PpdbDocument[];
}

const VALID_DOC_TYPES = new Set<PpdbDocType>(['kk', 'akta', 'rapor', 'ijazah', 'foto', 'sertifikat']);
const VALID_STATUSES = new Set<PpdbApplicantStatus>([
	'submitted',
	'verified',
	'accepted',
	'waitlisted',
	'rejected'
]);
const VALID_DOC_VERIFICATIONS = new Set<PpdbDocVerificationStatus>(['pending', 'valid', 'invalid']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const PPDB_DDL_STATEMENTS = [
	`CREATE TABLE IF NOT EXISTS \`ppdb_waves\` (
		\`id\` varchar(36) NOT NULL,
		\`tenant_id\` varchar(36) NOT NULL,
		\`name\` varchar(150) NOT NULL,
		\`academic_year\` varchar(30) NOT NULL,
		\`tracks_json\` json NOT NULL,
		\`programs_json\` json NOT NULL,
		\`quota\` int NOT NULL DEFAULT 100,
		\`start_date\` date NOT NULL,
		\`end_date\` date NOT NULL,
		\`is_active\` boolean NOT NULL DEFAULT true,
		\`announcement_open\` boolean NOT NULL DEFAULT false,
		\`notes\` text,
		\`created_at\` timestamp NOT NULL DEFAULT (now()),
		\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
		CONSTRAINT \`ppdb_waves_id\` PRIMARY KEY(\`id\`),
		CONSTRAINT \`ppdb_waves_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
		INDEX \`ppdb_waves_tenant_idx\` (\`tenant_id\`)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
	`CREATE TABLE IF NOT EXISTS \`ppdb_applicants\` (
		\`id\` varchar(36) NOT NULL,
		\`tenant_id\` varchar(36) NOT NULL,
		\`wave_id\` varchar(36) NOT NULL,
		\`registration_number\` varchar(30) NOT NULL,
		\`track\` varchar(50) NOT NULL,
		\`program\` varchar(100) NOT NULL,
		\`full_name\` varchar(200) NOT NULL,
		\`nisn\` varchar(20) NOT NULL,
		\`nik\` varchar(20),
		\`gender\` enum('L','P') NOT NULL DEFAULT 'L',
		\`birth_place\` varchar(100),
		\`birth_date\` date,
		\`origin_school\` varchar(200),
		\`average_score\` double,
		\`parent_name\` varchar(200) NOT NULL,
		\`parent_phone\` varchar(30) NOT NULL,
		\`email\` varchar(150),
		\`address\` text NOT NULL,
		\`status\` enum('submitted','verified','accepted','waitlisted','rejected') NOT NULL DEFAULT 'submitted',
		\`reviewer_notes\` text,
		\`verified_by\` varchar(36),
		\`verified_at\` timestamp NULL,
		\`created_at\` timestamp NOT NULL DEFAULT (now()),
		\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
		CONSTRAINT \`ppdb_applicants_id\` PRIMARY KEY(\`id\`),
		CONSTRAINT \`ppdb_applicants_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
		CONSTRAINT \`ppdb_applicants_wave_fk\` FOREIGN KEY (\`wave_id\`) REFERENCES \`ppdb_waves\`(\`id\`) ON DELETE CASCADE,
		UNIQUE INDEX \`ppdb_applicants_reg_num_uq\` (\`tenant_id\`, \`registration_number\`),
		INDEX \`ppdb_applicants_wave_idx\` (\`tenant_id\`, \`wave_id\`),
		INDEX \`ppdb_applicants_nisn_idx\` (\`tenant_id\`, \`nisn\`)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
	`CREATE TABLE IF NOT EXISTS \`ppdb_documents\` (
		\`id\` varchar(36) NOT NULL,
		\`tenant_id\` varchar(36) NOT NULL,
		\`applicant_id\` varchar(36) NOT NULL,
		\`doc_type\` enum('kk','akta','rapor','ijazah','foto','sertifikat') NOT NULL,
		\`file_name\` varchar(255) NOT NULL,
		\`file_url\` varchar(500) NOT NULL,
		\`mime_type\` varchar(100),
		\`file_size\` int NOT NULL DEFAULT 0,
		\`verification_status\` enum('pending','valid','invalid') NOT NULL DEFAULT 'pending',
		\`notes\` text,
		\`created_at\` timestamp NOT NULL DEFAULT (now()),
		CONSTRAINT \`ppdb_documents_id\` PRIMARY KEY(\`id\`),
		CONSTRAINT \`ppdb_documents_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
		CONSTRAINT \`ppdb_documents_applicant_fk\` FOREIGN KEY (\`applicant_id\`) REFERENCES \`ppdb_applicants\`(\`id\`) ON DELETE CASCADE,
		INDEX \`ppdb_documents_applicant_idx\` (\`tenant_id\`, \`applicant_id\`)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
];

let tablesEnsured = false;

function getTodayDateString(): string {
	return new Date().toISOString().slice(0, 10);
}

function isPdfBuffer(buffer: Buffer): boolean {
	if (!buffer || buffer.length < 5) return false;
	return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

function detectFileExtension(mimeType: string, originalName: string): string {
	const map: Record<string, string> = {
		'application/pdf': 'pdf',
		'image/jpeg': 'jpg',
		'image/jpg': 'jpg',
		'image/png': 'png',
		'image/webp': 'webp'
	};
	if (map[mimeType]) return map[mimeType];
	const parts = originalName.toLowerCase().split('.');
	const ext = parts.length > 1 ? parts[parts.length - 1] : 'bin';
	return ['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'bin';
}

function sanitizeSafeFileName(name: string): string {
	return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180) || 'berkas';
}

export const ppdbService = {
	async installPluginTables(): Promise<void> {
		for (const stmt of PPDB_DDL_STATEMENTS) {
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
		await db.execute(sql.raw('DROP TABLE IF EXISTS `ppdb_documents`;'));
		await db.execute(sql.raw('DROP TABLE IF EXISTS `ppdb_applicants`;'));
		await db.execute(sql.raw('DROP TABLE IF EXISTS `ppdb_waves`;'));
		tablesEnsured = false;
	},

	/**
	 * Public portal data: active registration waves with real quota and open status
	 */
	async getPublicPortalData(tenantId: string): Promise<{ waves: WaveWithStats[] }> {
		await this.autoEnsureTables();

		const waves = await db
			.select()
			.from(ppdbWaves)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.isActive, true)))
			.orderBy(asc(ppdbWaves.startDate), desc(ppdbWaves.createdAt));

		const counts = await db
			.select({
				waveId: ppdbApplicants.waveId,
				status: ppdbApplicants.status,
				total: sql<number>`count(*)`
			})
			.from(ppdbApplicants)
			.where(eq(ppdbApplicants.tenantId, tenantId))
			.groupBy(ppdbApplicants.waveId, ppdbApplicants.status);

		const statsMap = new Map<string, { total: number; accepted: number; verified: number }>();
		for (const row of counts) {
			const entry = statsMap.get(row.waveId) || { total: 0, accepted: 0, verified: 0 };
			const countVal = Number(row.total) || 0;
			entry.total += countVal;
			if (row.status === 'accepted') entry.accepted += countVal;
			if (row.status === 'verified') entry.verified += countVal;
			statsMap.set(row.waveId, entry);
		}

		const today = getTodayDateString();
		const enriched: WaveWithStats[] = waves.map((w) => {
			const stat = statsMap.get(w.id) || { total: 0, accepted: 0, verified: 0 };
			const remainingQuota = Math.max(0, w.quota - stat.total);
			const isWithinSchedule = today >= w.startDate && today <= w.endDate;
			return {
				...w,
				applicantCount: stat.total,
				acceptedCount: stat.accepted,
				verifiedCount: stat.verified,
				remainingQuota,
				isWithinSchedule
			};
		});

		return { waves: enriched };
	},

	/**
	 * Upload supporting applicant document (KK, Akta, Rapor, Ijazah, Pas Foto, Sertifikat)
	 */
	async uploadApplicantDocument(
		tenantId: string,
		docTypeRaw: string,
		file: File
	): Promise<{
		success: boolean;
		error?: string;
		file?: UploadedPpdbDocInput;
	}> {
		await this.autoEnsureTables();

		const docType = docTypeRaw as PpdbDocType;
		if (!VALID_DOC_TYPES.has(docType)) {
			return { success: false, error: 'Jenis berkas tidak valid.' };
		}

		if (!file || file.size === 0) {
			return { success: false, error: 'Berkas kosong atau tidak dipilih.' };
		}

		if (file.size > MAX_UPLOAD_BYTES) {
			return { success: false, error: 'Ukuran berkas maksimal 5 MB.' };
		}

		const arrayBuffer = await file.arrayBuffer();
		const buffer = Buffer.from(arrayBuffer);

		const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
		const validFile = isPdf ? isPdfBuffer(buffer) : isValidImageBuffer(buffer);
		if (!validFile) {
			return {
				success: false,
				error: 'Format berkas harus berupa gambar (JPG/PNG/WebP) atau dokumen PDF asli.'
			};
		}

		const mimeType = isPdf ? 'application/pdf' : file.type || 'image/jpeg';
		const ext = detectFileExtension(mimeType, file.name);
		const storagePath = `ppdb/${tenantId}/${docType}/${crypto.randomUUID()}.${ext}`;

		const uploaded = await storage.upload({
			path: storagePath,
			buffer,
			mimeType,
			visibility: 'public'
		});

		return {
			success: true,
			file: {
				docType,
				fileName: sanitizeSafeFileName(file.name),
				fileUrl: uploaded.url,
				mimeType,
				fileSize: uploaded.size
			}
		};
	},

	/**
	 * Submit new public PPDB registration
	 */
	async submitRegistration(
		tenantId: string,
		input: SubmitRegistrationInput,
		event?: RequestEvent
	): Promise<{
		success: boolean;
		error?: string;
		receipt?: {
			applicantId: string;
			registrationNumber: string;
			fullName: string;
			nisn: string;
			waveName: string;
			academicYear: string;
			track: string;
			program: string;
			createdAt: string;
		};
	}> {
		await this.autoEnsureTables();

		const fullName = input.fullName.trim();
		const nisn = input.nisn.replace(/\s+/g, '').trim();
		const parentName = input.parentName.trim();
		const parentPhone = input.parentPhone.trim();
		const address = input.address.trim();

		if (!input.waveId || !fullName || !nisn || !parentName || !parentPhone || !address) {
			return { success: false, error: 'Mohon lengkapi seluruh kolom wajib pendaftaran.' };
		}

		if (nisn.length < 5 || nisn.length > 20) {
			return { success: false, error: 'NISN harus terdiri dari 5 hingga 20 karakter.' };
		}

		const [wave] = await db
			.select()
			.from(ppdbWaves)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, input.waveId)))
			.limit(1);

		if (!wave) {
			return { success: false, error: 'Gelombang pendaftaran tidak ditemukan.' };
		}

		if (!wave.isActive) {
			return { success: false, error: 'Gelombang pendaftaran sedang ditutup sementara.' };
		}

		const today = getTodayDateString();
		if (today < wave.startDate || today > wave.endDate) {
			return {
				success: false,
				error: `Pendaftaran untuk ${wave.name} hanya dibuka pada tanggal ${wave.startDate} s.d. ${wave.endDate}.`
			};
		}

		const [{ count: existingWaveCount }] = await db
			.select({ count: sql<number>`count(*)` })
			.from(ppdbApplicants)
			.where(and(eq(ppdbApplicants.tenantId, tenantId), eq(ppdbApplicants.waveId, wave.id)));

		if (Number(existingWaveCount) >= wave.quota) {
			return { success: false, error: `Kuota pendaftaran untuk ${wave.name} sudah penuh.` };
		}

		const [duplicateNisn] = await db
			.select({ id: ppdbApplicants.id, registrationNumber: ppdbApplicants.registrationNumber })
			.from(ppdbApplicants)
			.where(
				and(
					eq(ppdbApplicants.tenantId, tenantId),
					eq(ppdbApplicants.waveId, wave.id),
					eq(ppdbApplicants.nisn, nisn)
				)
			)
			.limit(1);

		if (duplicateNisn) {
			return {
				success: false,
				error: `NISN ${nisn} sudah terdaftar pada ${wave.name} dengan nomor ${duplicateNisn.registrationNumber}.`
			};
		}

		const tracks = Array.isArray(wave.tracksJson) ? wave.tracksJson : [];
		const programs = Array.isArray(wave.programsJson) ? wave.programsJson : [];
		const selectedTrack = input.track.trim();
		const selectedProgram = input.program.trim();

		if (tracks.length > 0 && !tracks.includes(selectedTrack)) {
			return { success: false, error: 'Jalur pendaftaran tidak valid untuk gelombang ini.' };
		}
		if (programs.length > 0 && !programs.includes(selectedProgram)) {
			return { success: false, error: 'Pilihan jurusan/program tidak valid untuk gelombang ini.' };
		}

		const currentYear = new Date().getFullYear();
		const yearPrefix = `PPDB-${currentYear}-`;
		const [{ count: yearCount }] = await db
			.select({ count: sql<number>`count(*)` })
			.from(ppdbApplicants)
			.where(
				and(
					eq(ppdbApplicants.tenantId, tenantId),
					like(ppdbApplicants.registrationNumber, `${yearPrefix}%`)
				)
			);

		let sequence = Number(yearCount) + 1;
		let registrationNumber = `${yearPrefix}${String(sequence).padStart(4, '0')}`;
		for (let attempt = 0; attempt < 15; attempt++) {
			const [collision] = await db
				.select({ id: ppdbApplicants.id })
				.from(ppdbApplicants)
				.where(
					and(
						eq(ppdbApplicants.tenantId, tenantId),
						eq(ppdbApplicants.registrationNumber, registrationNumber)
					)
				)
				.limit(1);
			if (!collision) break;
			sequence++;
			registrationNumber = `${yearPrefix}${String(sequence).padStart(4, '0')}`;
		}

		const applicantId = crypto.randomUUID();
		const now = new Date();

		await db.insert(ppdbApplicants).values({
			id: applicantId,
			tenantId,
			waveId: wave.id,
			registrationNumber,
			track: selectedTrack || tracks[0] || 'Reguler',
			program: selectedProgram || programs[0] || 'Reguler',
			fullName,
			nisn,
			nik: input.nik?.trim() || null,
			gender: input.gender === 'P' ? 'P' : 'L',
			birthPlace: input.birthPlace?.trim() || null,
			birthDate: input.birthDate?.trim() || null,
			originSchool: input.originSchool?.trim() || null,
			averageScore:
				typeof input.averageScore === 'number' && !Number.isNaN(input.averageScore)
					? input.averageScore
					: null,
			parentName,
			parentPhone,
			email: input.email?.trim() || null,
			address,
			status: 'submitted',
			createdAt: now,
			updatedAt: now
		});

		const docs = (input.documents || []).filter(
			(d) => VALID_DOC_TYPES.has(d.docType) && d.fileUrl.trim().length > 0
		);
		if (docs.length > 0) {
			await db.insert(ppdbDocuments).values(
				docs.map((doc) => ({
					id: crypto.randomUUID(),
					tenantId,
					applicantId,
					docType: doc.docType,
					fileName: sanitizeSafeFileName(doc.fileName),
					fileUrl: doc.fileUrl.trim(),
					mimeType: doc.mimeType || null,
					fileSize: Number(doc.fileSize) || 0,
					verificationStatus: 'pending' as const,
					createdAt: now
				}))
			);
		}

		await logActivity({
			userId: null,
			tenantId,
			action: 'ppdb.register',
			entity: 'ppdb_applicants',
			details: `Pendaftaran baru ${registrationNumber} atas nama ${fullName} (${selectedTrack} - ${selectedProgram})`,
			event
		});

		// Notify tenant admins (best effort)
		try {
			const adminUsers = await db
				.select({ id: users.id })
				.from(users)
				.where(and(eq(users.tenantId, tenantId), eq(users.role, 'admin')));

			for (const admin of adminUsers) {
				await sendNotification({
					userId: admin.id,
					title: 'Pendaftar PPDB Baru',
					message: `${fullName} (${registrationNumber}) mendaftar di ${wave.name} jalur ${selectedTrack}.`,
					type: 'info',
					link: '/admin/ppdb'
				});
			}
		} catch (notifErr) {
			console.warn('PPDB admin notification skipped:', notifErr);
		}

		return {
			success: true,
			receipt: {
				applicantId,
				registrationNumber,
				fullName,
				nisn,
				waveName: wave.name,
				academicYear: wave.academicYear,
				track: selectedTrack || tracks[0] || 'Reguler',
				program: selectedProgram || programs[0] || 'Reguler',
				createdAt: now.toISOString()
			}
		};
	},

	/**
	 * Public status & graduation lookup by registrationNumber + NISN
	 */
	async checkApplicantStatus(
		tenantId: string,
		registrationNumberRaw: string,
		nisnRaw: string
	): Promise<{
		found: boolean;
		applicant?: {
			registrationNumber: string;
			fullName: string;
			nisn: string;
			gender: 'L' | 'P';
			originSchool: string | null;
			track: string;
			program: string;
			waveName: string;
			academicYear: string;
			announcementOpen: boolean;
			displayStatus: PpdbApplicantStatus;
			administrativeStatus: PpdbApplicantStatus;
			reviewerNotes: string | null;
			createdAt: Date;
			documents: Array<{
				id: string;
				docType: PpdbDocType;
				fileName: string;
				verificationStatus: PpdbDocVerificationStatus;
				notes: string | null;
			}>;
		};
	}> {
		await this.autoEnsureTables();

		const regNum = registrationNumberRaw.trim().toUpperCase();
		const nisn = nisnRaw.replace(/\s+/g, '').trim();
		if (!regNum || !nisn) return { found: false };

		const [applicant] = await db
			.select()
			.from(ppdbApplicants)
			.where(
				and(
					eq(ppdbApplicants.tenantId, tenantId),
					eq(ppdbApplicants.registrationNumber, regNum),
					eq(ppdbApplicants.nisn, nisn)
				)
			)
			.limit(1);

		if (!applicant) return { found: false };

		const [wave] = await db
			.select()
			.from(ppdbWaves)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, applicant.waveId)))
			.limit(1);

		const docs = await db
			.select({
				id: ppdbDocuments.id,
				docType: ppdbDocuments.docType,
				fileName: ppdbDocuments.fileName,
				verificationStatus: ppdbDocuments.verificationStatus,
				notes: ppdbDocuments.notes
			})
			.from(ppdbDocuments)
			.where(
				and(eq(ppdbDocuments.tenantId, tenantId), eq(ppdbDocuments.applicantId, applicant.id))
			);

		const announcementOpen = Boolean(wave?.announcementOpen);
		const isFinalDecision =
			applicant.status === 'accepted' ||
			applicant.status === 'waitlisted' ||
			applicant.status === 'rejected';

		// Keep graduation outcome concealed until committee opens announcement
		const displayStatus: PpdbApplicantStatus =
			!announcementOpen && isFinalDecision ? 'verified' : applicant.status;

		return {
			found: true,
			applicant: {
				registrationNumber: applicant.registrationNumber,
				fullName: applicant.fullName,
				nisn: applicant.nisn,
				gender: applicant.gender,
				originSchool: applicant.originSchool,
				track: applicant.track,
				program: applicant.program,
				waveName: wave?.name || '-',
				academicYear: wave?.academicYear || '-',
				announcementOpen,
				displayStatus,
				administrativeStatus: applicant.status,
				reviewerNotes: announcementOpen ? applicant.reviewerNotes : null,
				createdAt: applicant.createdAt,
				documents: docs
			}
		};
	},

	/**
	 * Admin dashboard overview: KPIs, waves, and filtered applicants with documents
	 */
	async getAdminOverview(tenantId: string, filters: PpdbAdminFilters = {}) {
		await this.autoEnsureTables();

		const page = Math.max(1, filters.page || 1);
		const limit = Math.min(100, Math.max(5, filters.limit || 20));
		const offset = (page - 1) * limit;

		const waves = await db
			.select()
			.from(ppdbWaves)
			.where(eq(ppdbWaves.tenantId, tenantId))
			.orderBy(desc(ppdbWaves.createdAt));

		const allStatusCounts = await db
			.select({
				waveId: ppdbApplicants.waveId,
				status: ppdbApplicants.status,
				total: sql<number>`count(*)`
			})
			.from(ppdbApplicants)
			.where(eq(ppdbApplicants.tenantId, tenantId))
			.groupBy(ppdbApplicants.waveId, ppdbApplicants.status);

		const kpi = {
			total: 0,
			submitted: 0,
			verified: 0,
			accepted: 0,
			waitlisted: 0,
			rejected: 0
		};

		const waveStatsMap = new Map<string, { total: number; accepted: number; verified: number }>();
		for (const row of allStatusCounts) {
			const c = Number(row.total) || 0;
			kpi.total += c;
			if (row.status === 'submitted') kpi.submitted += c;
			else if (row.status === 'verified') kpi.verified += c;
			else if (row.status === 'accepted') kpi.accepted += c;
			else if (row.status === 'waitlisted') kpi.waitlisted += c;
			else if (row.status === 'rejected') kpi.rejected += c;

			const ws = waveStatsMap.get(row.waveId) || { total: 0, accepted: 0, verified: 0 };
			ws.total += c;
			if (row.status === 'accepted') ws.accepted += c;
			if (row.status === 'verified') ws.verified += c;
			waveStatsMap.set(row.waveId, ws);
		}

		const today = getTodayDateString();
		const wavesWithStats: WaveWithStats[] = waves.map((w) => {
			const ws = waveStatsMap.get(w.id) || { total: 0, accepted: 0, verified: 0 };
			return {
				...w,
				applicantCount: ws.total,
				acceptedCount: ws.accepted,
				verifiedCount: ws.verified,
				remainingQuota: Math.max(0, w.quota - ws.total),
				isWithinSchedule: today >= w.startDate && today <= w.endDate
			};
		});

		const conditions = [eq(ppdbApplicants.tenantId, tenantId)];
		if (filters.waveId && filters.waveId !== 'all') {
			conditions.push(eq(ppdbApplicants.waveId, filters.waveId));
		}
		if (filters.status && filters.status !== 'all' && VALID_STATUSES.has(filters.status)) {
			conditions.push(eq(ppdbApplicants.status, filters.status));
		}
		if (filters.track && filters.track !== 'all') {
			conditions.push(eq(ppdbApplicants.track, filters.track));
		}
		if (filters.search && filters.search.trim().length > 0) {
			const q = `%${filters.search.trim()}%`;
			conditions.push(
				or(
					like(ppdbApplicants.fullName, q),
					like(ppdbApplicants.nisn, q),
					like(ppdbApplicants.registrationNumber, q),
					like(ppdbApplicants.originSchool, q)
				)!
			);
		}

		const whereClause = and(...conditions);

		const [{ count: filteredCount }] = await db
			.select({ count: sql<number>`count(*)` })
			.from(ppdbApplicants)
			.where(whereClause);

		const rows = await db
			.select()
			.from(ppdbApplicants)
			.where(whereClause)
			.orderBy(desc(ppdbApplicants.createdAt))
			.limit(limit)
			.offset(offset);

		const applicantIds = rows.map((r) => r.id);
		const docsByApplicant = new Map<string, PpdbDocument[]>();

		if (applicantIds.length > 0) {
			const docs = await db
				.select()
				.from(ppdbDocuments)
				.where(
					and(
						eq(ppdbDocuments.tenantId, tenantId),
						inArray(ppdbDocuments.applicantId, applicantIds)
					)
				)
				.orderBy(asc(ppdbDocuments.createdAt));

			for (const doc of docs) {
				const list = docsByApplicant.get(doc.applicantId) || [];
				list.push(doc);
				docsByApplicant.set(doc.applicantId, list);
			}
		}

		const waveNameMap = new Map(waves.map((w) => [w.id, w]));
		const applicants: ApplicantWithRelations[] = rows.map((r) => {
			const wave = waveNameMap.get(r.waveId);
			return {
				...r,
				waveName: wave?.name || '-',
				academicYear: wave?.academicYear || '-',
				documents: docsByApplicant.get(r.id) || []
			};
		});

		const trackSet = new Set<string>();
		for (const w of waves) {
			for (const t of w.tracksJson || []) trackSet.add(t);
		}

		return {
			kpi,
			waves: wavesWithStats,
			applicants,
			availableTracks: Array.from(trackSet),
			pagination: {
				page,
				limit,
				total: Number(filteredCount) || 0,
				totalPages: Math.max(1, Math.ceil((Number(filteredCount) || 0) / limit))
			}
		};
	},

	async createWave(
		tenantId: string,
		input: WaveInput,
		userId: string,
		event?: RequestEvent
	): Promise<PpdbWave> {
		await this.autoEnsureTables();

		const id = crypto.randomUUID();
		const now = new Date();
		const tracks = input.tracks.map((s) => s.trim()).filter(Boolean);
		const programs = input.programs.map((s) => s.trim()).filter(Boolean);

		await db.insert(ppdbWaves).values({
			id,
			tenantId,
			name: input.name.trim(),
			academicYear: input.academicYear.trim(),
			tracksJson: tracks.length > 0 ? tracks : ['Zonasi', 'Prestasi', 'Afirmasi'],
			programsJson: programs.length > 0 ? programs : ['Reguler'],
			quota: Math.max(1, Math.floor(Number(input.quota) || 100)),
			startDate: input.startDate,
			endDate: input.endDate,
			isActive: input.isActive ?? true,
			announcementOpen: input.announcementOpen ?? false,
			notes: input.notes?.trim() || null,
			createdAt: now,
			updatedAt: now
		});

		await logActivity({
			userId,
			tenantId,
			action: 'ppdb.wave_create',
			entity: 'ppdb_waves',
			details: `Membuat gelombang PPDB: ${input.name} (${input.academicYear})`,
			event
		});

		const [created] = await db
			.select()
			.from(ppdbWaves)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, id)))
			.limit(1);

		return created;
	},

	async updateWave(
		tenantId: string,
		waveId: string,
		input: Partial<WaveInput>,
		userId: string,
		event?: RequestEvent
	): Promise<PpdbWave | null> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(ppdbWaves)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, waveId)))
			.limit(1);

		if (!existing) return null;

		const updates: Partial<typeof ppdbWaves.$inferInsert> = {
			updatedAt: new Date()
		};

		if (input.name !== undefined) updates.name = input.name.trim();
		if (input.academicYear !== undefined) updates.academicYear = input.academicYear.trim();
		if (input.tracks !== undefined) {
			const clean = input.tracks.map((s) => s.trim()).filter(Boolean);
			if (clean.length > 0) updates.tracksJson = clean;
		}
		if (input.programs !== undefined) {
			const clean = input.programs.map((s) => s.trim()).filter(Boolean);
			if (clean.length > 0) updates.programsJson = clean;
		}
		if (input.quota !== undefined) {
			updates.quota = Math.max(1, Math.floor(Number(input.quota) || 100));
		}
		if (input.startDate !== undefined) updates.startDate = input.startDate;
		if (input.endDate !== undefined) updates.endDate = input.endDate;
		if (input.isActive !== undefined) updates.isActive = input.isActive;
		if (input.announcementOpen !== undefined) updates.announcementOpen = input.announcementOpen;
		if (input.notes !== undefined) updates.notes = input.notes.trim() || null;

		await db
			.update(ppdbWaves)
			.set(updates)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, waveId)));

		await logActivity({
			userId,
			tenantId,
			action: 'ppdb.wave_update',
			entity: 'ppdb_waves',
			details: `Memperbarui gelombang PPDB: ${updates.name || existing.name}`,
			event
		});

		const [updated] = await db
			.select()
			.from(ppdbWaves)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, waveId)))
			.limit(1);

		return updated || null;
	},

	async toggleWaveField(
		tenantId: string,
		waveId: string,
		field: 'isActive' | 'announcementOpen',
		userId: string,
		event?: RequestEvent
	): Promise<PpdbWave | null> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(ppdbWaves)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, waveId)))
			.limit(1);

		if (!existing) return null;

		const nextVal = field === 'isActive' ? !existing.isActive : !existing.announcementOpen;

		await db
			.update(ppdbWaves)
			.set({
				[field]: nextVal,
				updatedAt: new Date()
			})
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, waveId)));

		await logActivity({
			userId,
			tenantId,
			action: field === 'isActive' ? 'ppdb.wave_toggle_active' : 'ppdb.wave_toggle_announcement',
			entity: 'ppdb_waves',
			details: `Mengubah ${field} gelombang ${existing.name} menjadi ${nextVal ? 'Aktif/Dibuka' : 'Nonaktif/Ditutup'}`,
			event
		});

		const [updated] = await db
			.select()
			.from(ppdbWaves)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, waveId)))
			.limit(1);

		return updated || null;
	},

	async deleteWave(
		tenantId: string,
		waveId: string,
		userId: string,
		event?: RequestEvent
	): Promise<boolean> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(ppdbWaves)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, waveId)))
			.limit(1);

		if (!existing) return false;

		await db
			.delete(ppdbWaves)
			.where(and(eq(ppdbWaves.tenantId, tenantId), eq(ppdbWaves.id, waveId)));

		await logActivity({
			userId,
			tenantId,
			action: 'ppdb.wave_delete',
			entity: 'ppdb_waves',
			details: `Menghapus gelombang PPDB: ${existing.name}`,
			event
		});

		return true;
	},

	async updateApplicantStatus(
		tenantId: string,
		applicantId: string,
		status: PpdbApplicantStatus,
		reviewerNotes: string | undefined,
		userId: string,
		event?: RequestEvent
	): Promise<PpdbApplicant | null> {
		await this.autoEnsureTables();

		if (!VALID_STATUSES.has(status)) return null;

		const [existing] = await db
			.select()
			.from(ppdbApplicants)
			.where(and(eq(ppdbApplicants.tenantId, tenantId), eq(ppdbApplicants.id, applicantId)))
			.limit(1);

		if (!existing) return null;

		const now = new Date();
		await db
			.update(ppdbApplicants)
			.set({
				status,
				reviewerNotes: reviewerNotes !== undefined ? reviewerNotes.trim() || null : existing.reviewerNotes,
				verifiedBy: userId,
				verifiedAt: now,
				updatedAt: now
			})
			.where(and(eq(ppdbApplicants.tenantId, tenantId), eq(ppdbApplicants.id, applicantId)));

		await logActivity({
			userId,
			tenantId,
			action: 'ppdb.applicant_status',
			entity: 'ppdb_applicants',
			details: `Mengubah status pendaftar ${existing.registrationNumber} (${existing.fullName}) menjadi ${status}`,
			event
		});

		const [updated] = await db
			.select()
			.from(ppdbApplicants)
			.where(and(eq(ppdbApplicants.tenantId, tenantId), eq(ppdbApplicants.id, applicantId)))
			.limit(1);

		return updated || null;
	},

	async verifyDocument(
		tenantId: string,
		documentId: string,
		verificationStatus: PpdbDocVerificationStatus,
		notes: string | undefined,
		userId: string,
		event?: RequestEvent
	): Promise<PpdbDocument | null> {
		await this.autoEnsureTables();

		if (!VALID_DOC_VERIFICATIONS.has(verificationStatus)) return null;

		const [existing] = await db
			.select()
			.from(ppdbDocuments)
			.where(and(eq(ppdbDocuments.tenantId, tenantId), eq(ppdbDocuments.id, documentId)))
			.limit(1);

		if (!existing) return null;

		await db
			.update(ppdbDocuments)
			.set({
				verificationStatus,
				notes: notes !== undefined ? notes.trim() || null : existing.notes
			})
			.where(and(eq(ppdbDocuments.tenantId, tenantId), eq(ppdbDocuments.id, documentId)));

		await logActivity({
			userId,
			tenantId,
			action: 'ppdb.document_verify',
			entity: 'ppdb_documents',
			details: `Verifikasi berkas ${existing.docType} (${existing.fileName}) menjadi ${verificationStatus}`,
			event
		});

		const [updated] = await db
			.select()
			.from(ppdbDocuments)
			.where(and(eq(ppdbDocuments.tenantId, tenantId), eq(ppdbDocuments.id, documentId)))
			.limit(1);

		return updated || null;
	},

	async deleteApplicant(
		tenantId: string,
		applicantId: string,
		userId: string,
		event?: RequestEvent
	): Promise<boolean> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(ppdbApplicants)
			.where(and(eq(ppdbApplicants.tenantId, tenantId), eq(ppdbApplicants.id, applicantId)))
			.limit(1);

		if (!existing) return false;

		await db
			.delete(ppdbApplicants)
			.where(and(eq(ppdbApplicants.tenantId, tenantId), eq(ppdbApplicants.id, applicantId)));

		await logActivity({
			userId,
			tenantId,
			action: 'ppdb.applicant_delete',
			entity: 'ppdb_applicants',
			details: `Menghapus pendaftar ${existing.registrationNumber} (${existing.fullName})`,
			event
		});

		return true;
	},

	async exportApplicantsCsv(
		tenantId: string,
		filters: Omit<PpdbAdminFilters, 'page' | 'limit'> = {},
		userId?: string,
		event?: RequestEvent
	): Promise<string> {
		await this.autoEnsureTables();

		const waves = await db
			.select()
			.from(ppdbWaves)
			.where(eq(ppdbWaves.tenantId, tenantId));
		const waveMap = new Map(waves.map((w) => [w.id, w]));

		const conditions = [eq(ppdbApplicants.tenantId, tenantId)];
		if (filters.waveId && filters.waveId !== 'all') {
			conditions.push(eq(ppdbApplicants.waveId, filters.waveId));
		}
		if (filters.status && filters.status !== 'all' && VALID_STATUSES.has(filters.status)) {
			conditions.push(eq(ppdbApplicants.status, filters.status));
		}
		if (filters.track && filters.track !== 'all') {
			conditions.push(eq(ppdbApplicants.track, filters.track));
		}
		if (filters.search && filters.search.trim().length > 0) {
			const q = `%${filters.search.trim()}%`;
			conditions.push(
				or(
					like(ppdbApplicants.fullName, q),
					like(ppdbApplicants.nisn, q),
					like(ppdbApplicants.registrationNumber, q),
					like(ppdbApplicants.originSchool, q)
				)!
			);
		}

		const rows = await db
			.select()
			.from(ppdbApplicants)
			.where(and(...conditions))
			.orderBy(asc(ppdbApplicants.registrationNumber));

		const headers = [
			'No Pendaftaran',
			'Gelombang',
			'Tahun Ajaran',
			'Jalur',
			'Program/Jurusan',
			'Nama Lengkap',
			'NISN',
			'NIK',
			'L/P',
			'Tempat Lahir',
			'Tanggal Lahir',
			'Asal Sekolah',
			'Rata-rata Rapor',
			'Nama Orang Tua/Wali',
			'No WA Orang Tua/Wali',
			'Email',
			'Alamat',
			'Status',
			'Catatan Panitia',
			'Tanggal Daftar'
		];

		const csvRows = [headers.map((h) => sanitizeCsvCell(h)).join(',')];
		for (const row of rows) {
			const wave = waveMap.get(row.waveId);
			csvRows.push(
				[
					row.registrationNumber,
					wave?.name || '-',
					wave?.academicYear || '-',
					row.track,
					row.program,
					row.fullName,
					row.nisn,
					row.nik || '',
					row.gender,
					row.birthPlace || '',
					row.birthDate || '',
					row.originSchool || '',
					row.averageScore ?? '',
					row.parentName,
					row.parentPhone,
					row.email || '',
					row.address,
					row.status,
					row.reviewerNotes || '',
					row.createdAt.toISOString().slice(0, 10)
				]
					.map((v) => sanitizeCsvCell(v))
					.join(',')
			);
		}

		if (userId) {
			await logActivity({
				userId,
				tenantId,
				action: 'ppdb.export_csv',
				entity: 'ppdb_applicants',
				details: `Mengekspor ${rows.length} data pendaftar PPDB ke CSV`,
				event
			});
		}

		return csvRows.join('\r\n');
	}
};
