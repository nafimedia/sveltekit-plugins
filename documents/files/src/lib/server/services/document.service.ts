import {
	db,
	documents,
	documentCategories,
	documentAuditLogs,
	type DocumentItem,
	type NewDocumentItem,
	type DocumentCategory
} from '$lib/server/db';
import { eq, and, desc, sql, ilike, or, count } from 'drizzle-orm';
import { logActivity } from '$lib/server/logger';
import { cacheGet, cacheSet, cacheDel } from '$lib/server/redis';
import { sanitizeCsvCell } from '$lib/server/utils/security';
import { GOVERNANCE_TEMPLATES } from '$lib/data/governanceTemplates';
import type { RequestEvent } from '@sveltejs/kit';
import crypto from 'crypto';

export interface DocumentSummary {
	totalDocuments: number;
	totalSop: number;
	totalInfosec: number;
	totalUserManuals: number;
	totalDownloads: number;
	needsReviewCount: number;
}

export interface DocumentFilterOptions {
	search?: string;
	categoryId?: string;
	accessLevel?: string;
	status?: string;
	year?: string;
	page?: number;
	limit?: number;
}

export const documentService = {
	/**
	 * Menghitung metrik ringkasan dokumen tata kelola & SOP secara riil dari basis data
	 */
	async getSummary(tenantId: string): Promise<DocumentSummary> {
		const cacheKey = `documents:summary:${tenantId}`;
		const cached = await cacheGet<DocumentSummary>(cacheKey);
		if (cached) return cached;

		const [totalDocsRes] = await db
			.select({ val: count() })
			.from(documents)
			.where(and(eq(documents.tenantId, tenantId), eq(documents.status, 'effective')));

		const [downloadsRes] = await db
			.select({ val: sql<number>`COALESCE(SUM(${documents.downloadCount}), 0)` })
			.from(documents)
			.where(eq(documents.tenantId, tenantId));

		// Count per key categories
		const cats = await db
			.select({ id: documentCategories.id, slug: documentCategories.slug })
			.from(documentCategories)
			.where(eq(documentCategories.tenantId, tenantId));

		const sopCat = cats.find((c) => c.slug === 'sop-operasional');
		const infosecCat = cats.find((c) => c.slug === 'kebijakan-infosec');
		const manualCat = cats.find((c) => c.slug === 'user-manual');

		let totalSop = 0;
		let totalInfosec = 0;
		let totalUserManuals = 0;

		if (sopCat) {
			const [res] = await db
				.select({ val: count() })
				.from(documents)
				.where(and(eq(documents.tenantId, tenantId), eq(documents.categoryId, sopCat.id)));
			totalSop = Number(res?.val || 0);
		}

		if (infosecCat) {
			const [res] = await db
				.select({ val: count() })
				.from(documents)
				.where(and(eq(documents.tenantId, tenantId), eq(documents.categoryId, infosecCat.id)));
			totalInfosec = Number(res?.val || 0);
		}

		if (manualCat) {
			const [res] = await db
				.select({ val: count() })
				.from(documents)
				.where(and(eq(documents.tenantId, tenantId), eq(documents.categoryId, manualCat.id)));
			totalUserManuals = Number(res?.val || 0);
		}

		// Needs review: documents where effectiveDate + reviewCycleMonths months is past or near
		const [reviewRes] = await db
			.select({ val: count() })
			.from(documents)
			.where(
				and(
					eq(documents.tenantId, tenantId),
					eq(documents.status, 'effective'),
					sql`DATE_ADD(${documents.effectiveDate}, INTERVAL ${documents.reviewCycleMonths} MONTH) <= NOW()`
				)
			);

		const summary: DocumentSummary = {
			totalDocuments: Number(totalDocsRes?.val || 0),
			totalSop,
			totalInfosec,
			totalUserManuals,
			totalDownloads: Number(downloadsRes?.val || 0),
			needsReviewCount: Number(reviewRes?.val || 0)
		};

		await cacheSet(cacheKey, summary, 60);
		return summary;
	},

	/**
	 * Mengambil daftar kategori dokumen
	 */
	async getCategories(tenantId: string): Promise<DocumentCategory[]> {
		return db
			.select()
			.from(documentCategories)
			.where(eq(documentCategories.tenantId, tenantId))
			.orderBy(documentCategories.displayOrder);
	},

	/**
	 * Mengambil daftar tahun arsip beserta jumlah dokumen per tahun
	 */
	async getArchiveYears(tenantId: string): Promise<{ year: number; count: number }[]> {
		const res = await db
			.select({
				year: sql<number>`YEAR(${documents.effectiveDate})`,
				count: count()
			})
			.from(documents)
			.where(eq(documents.tenantId, tenantId))
			.groupBy(sql`YEAR(${documents.effectiveDate})`)
			.orderBy(desc(sql`YEAR(${documents.effectiveDate})`));

		return res
			.filter((r) => r.year !== null && !isNaN(Number(r.year)))
			.map((r) => ({ year: Number(r.year), count: Number(r.count) }));
	},

	/**
	 * Mengambil daftar dokumen dengan filter dan paginasi
	 */
	async getDocuments(tenantId: string, options: DocumentFilterOptions = {}) {
		const page = Math.max(1, options.page || 1);
		const limit = Math.min(100, Math.max(1, options.limit || 15));
		const offset = (page - 1) * limit;

		const conditions = [eq(documents.tenantId, tenantId)];

		if (options.categoryId && options.categoryId !== 'all') {
			conditions.push(eq(documents.categoryId, options.categoryId));
		}

		if (options.accessLevel && options.accessLevel !== 'all') {
			conditions.push(
				eq(
					documents.accessLevel,
					options.accessLevel as 'public' | 'internal' | 'restricted'
				)
			);
		}

		if (options.status && options.status !== 'all') {
			conditions.push(
				eq(
					documents.status,
					options.status as 'draft' | 'under_review' | 'effective' | 'archived'
				)
			);
		}

		if (options.year && options.year !== 'all') {
			const y = parseInt(options.year, 10);
			if (!isNaN(y)) {
				conditions.push(sql`YEAR(${documents.effectiveDate}) = ${y}`);
			}
		}

		if (options.search && options.search.trim()) {
			const term = `%${options.search.trim()}%`;
			conditions.push(
				or(
					ilike(documents.title, term),
					ilike(documents.documentNumber, term),
					ilike(documents.authorDepartment, term)
				)!
			);
		}

		const whereClause = and(...conditions);

		const [totalRes] = await db
			.select({ count: count() })
			.from(documents)
			.where(whereClause);

		const items = await db
			.select({
				id: documents.id,
				tenantId: documents.tenantId,
				categoryId: documents.categoryId,
				title: documents.title,
				coverSubtitle: documents.coverSubtitle,
				documentNumber: documents.documentNumber,
				version: documents.version,
				status: documents.status,
				accessLevel: documents.accessLevel,
				authorDepartment: documents.authorDepartment,
				authorRole: documents.authorRole,
				authorName: documents.authorName,
				authorNpp: documents.authorNpp,
				approvedBy: documents.approvedBy,
				approverRole: documents.approverRole,
				approverNip: documents.approverNip,
				effectiveDate: documents.effectiveDate,
				reviewCycleMonths: documents.reviewCycleMonths,
				fileUrl: documents.fileUrl,
				fileSize: documents.fileSize,
				fileType: documents.fileType,
				downloadCount: documents.downloadCount,
				changelog: documents.changelog,
				tags: documents.tags,
				createdAt: documents.createdAt,
				updatedAt: documents.updatedAt,
				categoryName: documentCategories.name,
				categoryIcon: documentCategories.icon,
				categorySlug: documentCategories.slug
			})
			.from(documents)
			.leftJoin(documentCategories, eq(documents.categoryId, documentCategories.id))
			.where(whereClause)
			.orderBy(desc(documents.effectiveDate), desc(documents.createdAt))
			.limit(limit)
			.offset(offset);

		return {
			items,
			pagination: {
				total: Number(totalRes?.count || 0),
				page,
				limit,
				totalPages: Math.ceil(Number(totalRes?.count || 0) / limit)
			}
		};
	},

	/**
	 * Mengambil dokumen publik untuk Portal Sivitas Akademika
	 */
	async getPublicDocuments(tenantId: string, categorySlug?: string, search?: string, year?: string) {
		const conditions = [
			eq(documents.tenantId, tenantId),
			eq(documents.status, 'effective'),
			eq(documents.accessLevel, 'public')
		];

		if (categorySlug && categorySlug !== 'all') {
			conditions.push(eq(documentCategories.slug, categorySlug));
		}

		if (year && year !== 'all') {
			const y = parseInt(year, 10);
			if (!isNaN(y)) {
				conditions.push(sql`YEAR(${documents.effectiveDate}) = ${y}`);
			}
		}

		if (search && search.trim()) {
			const term = `%${search.trim()}%`;
			conditions.push(
				or(ilike(documents.title, term), ilike(documents.documentNumber, term))!
			);
		}

		return db
			.select({
				id: documents.id,
				title: documents.title,
				documentNumber: documents.documentNumber,
				version: documents.version,
				authorDepartment: documents.authorDepartment,
				effectiveDate: documents.effectiveDate,
				fileUrl: documents.fileUrl,
				fileSize: documents.fileSize,
				fileType: documents.fileType,
				downloadCount: documents.downloadCount,
				changelog: documents.changelog,
				categoryName: documentCategories.name,
				categoryIcon: documentCategories.icon,
				categorySlug: documentCategories.slug
			})
			.from(documents)
			.leftJoin(documentCategories, eq(documents.categoryId, documentCategories.id))
			.where(and(...conditions))
			.orderBy(desc(documents.effectiveDate), desc(documents.createdAt));
	},

	/**
	 * Mengambil daftar tahun arsip publik beserta jumlah dokumen
	 */
	async getPublicArchiveYears(tenantId: string): Promise<{ year: number; count: number }[]> {
		const res = await db
			.select({
				year: sql<number>`YEAR(${documents.effectiveDate})`,
				count: count()
			})
			.from(documents)
			.where(
				and(
					eq(documents.tenantId, tenantId),
					eq(documents.status, 'effective'),
					eq(documents.accessLevel, 'public')
				)
			)
			.groupBy(sql`YEAR(${documents.effectiveDate})`)
			.orderBy(desc(sql`YEAR(${documents.effectiveDate})`));

		return res
			.filter((r) => r.year !== null && !isNaN(Number(r.year)))
			.map((r) => ({ year: Number(r.year), count: Number(r.count) }));
	},

	/**
	 * Mengambil detail 1 dokumen
	 */
	async getDocumentById(tenantId: string, id: string) {
		const rows = await db
			.select({
				id: documents.id,
				tenantId: documents.tenantId,
				categoryId: documents.categoryId,
				title: documents.title,
				coverSubtitle: documents.coverSubtitle,
				documentNumber: documents.documentNumber,
				version: documents.version,
				status: documents.status,
				accessLevel: documents.accessLevel,
				content: documents.content,
				authorDepartment: documents.authorDepartment,
				authorRole: documents.authorRole,
				authorName: documents.authorName,
				authorNpp: documents.authorNpp,
				approvedBy: documents.approvedBy,
				approverRole: documents.approverRole,
				approverNip: documents.approverNip,
				effectiveDate: documents.effectiveDate,
				reviewCycleMonths: documents.reviewCycleMonths,
				fileUrl: documents.fileUrl,
				fileSize: documents.fileSize,
				fileType: documents.fileType,
				downloadCount: documents.downloadCount,
				changelog: documents.changelog,
				tags: documents.tags,
				createdAt: documents.createdAt,
				updatedAt: documents.updatedAt,
				categoryName: documentCategories.name,
				categoryIcon: documentCategories.icon
			})
			.from(documents)
			.leftJoin(documentCategories, eq(documents.categoryId, documentCategories.id))
			.where(and(eq(documents.tenantId, tenantId), eq(documents.id, id)))
			.limit(1);

		return rows[0] || null;
	},

	/**
	 * Tambah dokumen baru
	 */
	async createDocument(
		tenantId: string,
		data: {
			categoryId?: string;
			title: string;
			coverSubtitle?: string;
			documentNumber?: string;
			version?: string;
			status?: 'draft' | 'under_review' | 'effective' | 'archived';
			accessLevel?: 'public' | 'internal' | 'restricted';
			content?: string;
			authorDepartment?: string;
			authorRole?: string;
			authorName?: string;
			authorNpp?: string;
			approvedBy?: string;
			approverRole?: string;
			approverNip?: string;
			effectiveDate?: Date | string;
			reviewCycleMonths?: number;
			fileUrl?: string;
			fileSize?: string;
			fileType?: string;
			changelog?: string;
			tags?: string[];
		},
		userId?: string,
		event?: RequestEvent
	) {
		const id = crypto.randomUUID();
		const effectiveDateVal = data.effectiveDate ? new Date(data.effectiveDate) : new Date();

		await db.insert(documents).values({
			id,
			tenantId,
			categoryId: data.categoryId || null,
			title: data.title,
			coverSubtitle: data.coverSubtitle || null,
			documentNumber: data.documentNumber || null,
			version: data.version || 'v1.0',
			status: data.status || 'effective',
			accessLevel: data.accessLevel || 'public',
			content: data.content || null,
			authorDepartment: data.authorDepartment || 'UPTSI UNU Purwokerto',
			authorRole: data.authorRole || 'Kepala UPTSI',
			authorName: data.authorName || 'Dr. Ari Tri Wibowo, S.H., M.H., M.Kn.',
			authorNpp: data.authorNpp || '19890721 201707 1 035',
			approvedBy: data.approvedBy || null,
			approverRole: data.approverRole || 'Wakil Rektor II',
			approverNip: data.approverNip || null,
			effectiveDate: effectiveDateVal,
			reviewCycleMonths: data.reviewCycleMonths || 12,
			fileUrl: data.fileUrl || null,
			fileSize: data.fileSize || null,
			fileType: data.fileType || 'PDF',
			downloadCount: 0,
			changelog: data.changelog || 'Penerbitan dokumen pertama.',
			tags: data.tags || []
		});

		await cacheDel(`documents:summary:${tenantId}`);

		if (userId) {
			await logActivity({
				userId,
				action: 'document.create',
				entity: 'document',
				details: `Menambahkan dokumen baru: ${data.title} (${data.version || 'v1.0'})`,
				event
			});
		}

		return id;
	},

	/**
	 * Perbarui metadata dokumen
	 */
	async updateDocument(
		tenantId: string,
		id: string,
		data: Partial<{
			categoryId: string;
			title: string;
			coverSubtitle: string;
			documentNumber: string;
			version: string;
			status: 'draft' | 'under_review' | 'effective' | 'archived';
			accessLevel: 'public' | 'internal' | 'restricted';
			content: string;
			authorDepartment: string;
			authorRole: string;
			authorName: string;
			authorNpp: string;
			approvedBy: string;
			approverRole: string;
			approverNip: string;
			effectiveDate: Date | string;
			reviewCycleMonths: number;
			fileUrl: string;
			fileSize: string;
			changelog: string;
			tags: string[];
		}>,
		userId?: string,
		event?: RequestEvent
	) {
		const updateValues: Record<string, unknown> = { ...data };
		if (data.effectiveDate) {
			updateValues.effectiveDate = new Date(data.effectiveDate);
		}

		await db
			.update(documents)
			.set(updateValues)
			.where(and(eq(documents.tenantId, tenantId), eq(documents.id, id)));

		await cacheDel(`documents:summary:${tenantId}`);

		if (userId) {
			await logActivity({
				userId,
				action: 'document.update',
				entity: 'document',
				details: `Memperbarui metadata dokumen ID: ${id}`,
				event
			});
		}
	},

	/**
	 * Inisialisasi 4 dokumen standar Fase 2 UPTSI UNU Purwokerto
	 */
	async seedFase2Documents(tenantId: string): Promise<number> {
		const existing = await db
			.select({ id: documents.id, docNumber: documents.documentNumber })
			.from(documents)
			.where(eq(documents.tenantId, tenantId));

		const categories = await this.getCategories(tenantId);
		const catMap = new Map(categories.map((c) => [c.slug, c.id]));

		let seededCount = 0;
		for (const tpl of GOVERNANCE_TEMPLATES) {
			const alreadyExists = existing.some(
				(e) => e.docNumber === tpl.documentNumber
			);
			if (!alreadyExists) {
				const categoryId = catMap.get(tpl.categorySlug) || null;
				await this.createDocument(tenantId, {
					categoryId: categoryId || undefined,
					title: tpl.title,
					coverSubtitle: tpl.coverSubtitle,
					documentNumber: tpl.documentNumber,
					version: tpl.version,
					status: tpl.status,
					accessLevel: tpl.accessLevel,
					content: tpl.content,
					authorDepartment: tpl.authorDepartment,
					authorRole: tpl.authorRole,
					authorName: tpl.authorName,
					authorNpp: tpl.authorNpp,
					approvedBy: tpl.approvedBy,
					approverRole: tpl.approverRole,
					approverNip: tpl.approverNip,
					effectiveDate: tpl.effectiveDate ? new Date(tpl.effectiveDate) : new Date('2024-09-02'),
					reviewCycleMonths: tpl.reviewCycleMonths,
					changelog: 'Penerbitan dokumen resmi Fase 2 Tata Kelola UPTSI UNU Purwokerto.',
					tags: tpl.tags
				});
				seededCount++;
			}
		}

		await cacheDel(`documents:summary:${tenantId}`);
		return seededCount;
	},

	/**
	 * Menaikkan versi dokumen (Revisi / Version Bumping)
	 */
	async bumpVersion(
		tenantId: string,
		id: string,
		newVersion: string,
		changelogNote: string,
		newFileUrl?: string,
		newFileSize?: string,
		userId?: string,
		event?: RequestEvent
	) {
		const current = await this.getDocumentById(tenantId, id);
		if (!current) throw new Error('Dokumen tidak ditemukan.');

		const mergedChangelog = `[${newVersion} - ${new Date().toLocaleDateString('id-ID')}]: ${changelogNote}\n${current.changelog || ''}`;

		const updateValues: Record<string, unknown> = {
			version: newVersion,
			changelog: mergedChangelog,
			effectiveDate: new Date()
		};

		if (newFileUrl) updateValues.fileUrl = newFileUrl;
		if (newFileSize) updateValues.fileSize = newFileSize;

		await db
			.update(documents)
			.set(updateValues)
			.where(and(eq(documents.tenantId, tenantId), eq(documents.id, id)));

		await cacheDel(`documents:summary:${tenantId}`);

		if (userId) {
			await logActivity({
				userId,
				action: 'document.bump_version',
				entity: 'document',
				details: `Menaikkan versi dokumen ${current.title} menjadi ${newVersion}`,
				event
			});
		}
	},

	/**
	 * Mencatat download dan menambahkan counter unduhan
	 */
	async recordDownload(
		tenantId: string,
		id: string,
		ipAddress?: string,
		userAgent?: string,
		userId?: string
	) {
		await db
			.update(documents)
			.set({
				downloadCount: sql`${documents.downloadCount} + 1`
			})
			.where(and(eq(documents.tenantId, tenantId), eq(documents.id, id)));

		await db.insert(documentAuditLogs).values({
			id: crypto.randomUUID(),
			tenantId,
			documentId: id,
			userId: userId || null,
			action: 'download',
			ipAddress: ipAddress || null,
			userAgent: userAgent || null
		});

		await cacheDel(`documents:summary:${tenantId}`);
	},

	/**
	 * Hapus dokumen
	 */
	async deleteDocument(tenantId: string, id: string, userId?: string, event?: RequestEvent) {
		const doc = await this.getDocumentById(tenantId, id);
		await db.delete(documents).where(and(eq(documents.tenantId, tenantId), eq(documents.id, id)));
		await cacheDel(`documents:summary:${tenantId}`);

		if (userId && doc) {
			await logActivity({
				userId,
				action: 'document.delete',
				entity: 'document',
				details: `Menghapus dokumen: ${doc.title} (${doc.version})`,
				event
			});
		}
	},

	/**
	 * Ekspor daftar dokumen ke CSV
	 */
	async exportCsv(tenantId: string): Promise<string> {
		const docs = await db
			.select({
				title: documents.title,
				documentNumber: documents.documentNumber,
				category: documentCategories.name,
				version: documents.version,
				status: documents.status,
				accessLevel: documents.accessLevel,
				department: documents.authorDepartment,
				effectiveDate: documents.effectiveDate,
				downloads: documents.downloadCount
			})
			.from(documents)
			.leftJoin(documentCategories, eq(documents.categoryId, documentCategories.id))
			.where(eq(documents.tenantId, tenantId))
			.orderBy(desc(documents.createdAt));

		const headers = [
			'Judul Dokumen',
			'Nomor SK / Dokumen',
			'Kategori',
			'Versi',
			'Status',
			'Tingkat Akses',
			'Departemen Pengesah',
			'Tanggal Efektif',
			'Jumlah Unduhan'
		];

		const rows = docs.map((d) => [
			sanitizeCsvCell(d.title || ''),
			sanitizeCsvCell(d.documentNumber || '-'),
			sanitizeCsvCell(d.category || '-'),
			sanitizeCsvCell(d.version),
			sanitizeCsvCell(d.status),
			sanitizeCsvCell(d.accessLevel),
			sanitizeCsvCell(d.department || ''),
			sanitizeCsvCell(d.effectiveDate ? new Date(d.effectiveDate).toLocaleDateString('id-ID') : '-'),
			sanitizeCsvCell(d.downloads)
		]);

		return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
	}
};
