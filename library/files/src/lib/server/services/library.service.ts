import {
	db,
	libraryBooks,
	libraryLoans,
	type LibraryBook,
	type LibraryLoan
} from '$lib/server/db';
import { eq, and, desc, asc, sql, like, or, gt, ne } from 'drizzle-orm';
import { logActivity } from '$lib/server/logger';
import { storage } from '$lib/server/storage';
import { isValidImageBuffer, sanitizeCsvCell } from '$lib/server/utils/security';
import type { RequestEvent } from '@sveltejs/kit';
import crypto from 'crypto';

export type LibraryBookType = 'physical' | 'ebook' | 'both';
export type LibraryLoanStatus = 'borrowed' | 'returned' | 'lost';

export interface LibraryCatalogFilters {
	page?: number;
	limit?: number;
	category?: string;
	bookType?: LibraryBookType | 'all';
	search?: string;
}

export interface LibraryAdminFilters {
	bookPage?: number;
	bookLimit?: number;
	category?: string;
	bookType?: LibraryBookType | 'all';
	bookSearch?: string;
	loanPage?: number;
	loanLimit?: number;
	loanStatus?: LibraryLoanStatus | 'overdue' | 'all';
	loanSearch?: string;
}

export interface LibraryBookInput {
	bookCode?: string;
	isbn?: string;
	title: string;
	author: string;
	publisher?: string;
	publishYear?: number | null;
	category: string;
	bookType: LibraryBookType;
	shelfLocation?: string;
	totalCopies: number;
	availableCopies?: number;
	coverUrl?: string;
	ebookUrl?: string;
	description?: string;
	isPublic?: boolean;
}

export interface LibraryLoanInput {
	bookId: string;
	borrowerName: string;
	borrowerIdentifier?: string;
	borrowerClass?: string;
	borrowerPhone?: string;
	borrowedAt: string;
	dueDate: string;
	notes?: string;
}

export interface LibraryLoanWithBook extends LibraryLoan {
	bookTitle: string;
	bookCode: string;
	isOverdue: boolean;
	overdueDays: number;
}

const VALID_BOOK_TYPES = new Set<LibraryBookType>(['physical', 'ebook', 'both']);
const VALID_LOAN_STATUSES = new Set<LibraryLoanStatus>(['borrowed', 'returned', 'lost']);
const MAX_COVER_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_EBOOK_BYTES = 25 * 1024 * 1024; // 25 MB

const LIBRARY_DDL_STATEMENTS = [
	`CREATE TABLE IF NOT EXISTS \`library_books\` (
		\`id\` varchar(36) NOT NULL,
		\`tenant_id\` varchar(36) NOT NULL,
		\`book_code\` varchar(40) NOT NULL,
		\`isbn\` varchar(40),
		\`title\` varchar(255) NOT NULL,
		\`author\` varchar(200) NOT NULL,
		\`publisher\` varchar(180),
		\`publish_year\` int,
		\`category\` varchar(100) NOT NULL,
		\`book_type\` enum('physical','ebook','both') NOT NULL DEFAULT 'physical',
		\`shelf_location\` varchar(100),
		\`total_copies\` int NOT NULL DEFAULT 1,
		\`available_copies\` int NOT NULL DEFAULT 1,
		\`cover_url\` varchar(500),
		\`ebook_url\` varchar(500),
		\`description\` text,
		\`view_count\` int NOT NULL DEFAULT 0,
		\`is_public\` boolean NOT NULL DEFAULT true,
		\`created_at\` timestamp NOT NULL DEFAULT (now()),
		\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
		CONSTRAINT \`library_books_id\` PRIMARY KEY(\`id\`),
		CONSTRAINT \`library_books_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
		UNIQUE INDEX \`library_books_code_uq\` (\`tenant_id\`, \`book_code\`),
		INDEX \`library_books_cat_idx\` (\`tenant_id\`, \`category\`)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

	`CREATE TABLE IF NOT EXISTS \`library_loans\` (
		\`id\` varchar(36) NOT NULL,
		\`tenant_id\` varchar(36) NOT NULL,
		\`book_id\` varchar(36) NOT NULL,
		\`loan_code\` varchar(40) NOT NULL,
		\`borrower_name\` varchar(200) NOT NULL,
		\`borrower_identifier\` varchar(50),
		\`borrower_class\` varchar(80),
		\`borrower_phone\` varchar(30),
		\`borrowed_at\` date NOT NULL,
		\`due_date\` date NOT NULL,
		\`returned_at\` date,
		\`status\` enum('borrowed','returned','lost') NOT NULL DEFAULT 'borrowed',
		\`notes\` text,
		\`handled_by\` varchar(36),
		\`created_at\` timestamp NOT NULL DEFAULT (now()),
		\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
		CONSTRAINT \`library_loans_id\` PRIMARY KEY(\`id\`),
		CONSTRAINT \`library_loans_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
		CONSTRAINT \`library_loans_book_fk\` FOREIGN KEY (\`book_id\`) REFERENCES \`library_books\`(\`id\`) ON DELETE CASCADE,
		UNIQUE INDEX \`library_loans_code_uq\` (\`tenant_id\`, \`loan_code\`),
		INDEX \`library_loans_status_idx\` (\`tenant_id\`, \`status\`),
		INDEX \`library_loans_book_idx\` (\`tenant_id\`, \`book_id\`)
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

function computeOverdueDays(dueDateStr: string, status: LibraryLoanStatus): number {
	if (status !== 'borrowed' || !dueDateStr) return 0;
	const today = getTodayDateString();
	if (dueDateStr >= today) return 0;
	const dueMs = new Date(dueDateStr).getTime();
	const todayMs = new Date(today).getTime();
	if (Number.isNaN(dueMs) || Number.isNaN(todayMs)) return 0;
	return Math.max(1, Math.floor((todayMs - dueMs) / 86400000));
}

function detectImageExtension(mimeType: string, name: string): string {
	const map: Record<string, string> = {
		'image/jpeg': 'jpg',
		'image/jpg': 'jpg',
		'image/png': 'png',
		'image/webp': 'webp'
	};
	if (map[mimeType]) return map[mimeType];
	const ext = name.toLowerCase().split('.').pop() || 'jpg';
	return ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
}

async function generateSequentialBookCode(tenantId: string): Promise<string> {
	const year = new Date().getFullYear();
	const prefix = `BK-${year}-`;
	const [{ count }] = await db
		.select({ count: sql<number>`count(*)` })
		.from(libraryBooks)
		.where(and(eq(libraryBooks.tenantId, tenantId), like(libraryBooks.bookCode, `${prefix}%`)));

	let seq = Number(count) + 1;
	let candidate = `${prefix}${String(seq).padStart(4, '0')}`;
	for (let attempt = 0; attempt < 15; attempt++) {
		const [dup] = await db
			.select({ id: libraryBooks.id })
			.from(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.bookCode, candidate)))
			.limit(1);
		if (!dup) return candidate;
		seq++;
		candidate = `${prefix}${String(seq).padStart(4, '0')}`;
	}
	return `${prefix}${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}

async function generateSequentialLoanCode(tenantId: string): Promise<string> {
	const year = new Date().getFullYear();
	const prefix = `PJM-${year}-`;
	const [{ count }] = await db
		.select({ count: sql<number>`count(*)` })
		.from(libraryLoans)
		.where(and(eq(libraryLoans.tenantId, tenantId), like(libraryLoans.loanCode, `${prefix}%`)));

	let seq = Number(count) + 1;
	let candidate = `${prefix}${String(seq).padStart(4, '0')}`;
	for (let attempt = 0; attempt < 15; attempt++) {
		const [dup] = await db
			.select({ id: libraryLoans.id })
			.from(libraryLoans)
			.where(and(eq(libraryLoans.tenantId, tenantId), eq(libraryLoans.loanCode, candidate)))
			.limit(1);
		if (!dup) return candidate;
		seq++;
		candidate = `${prefix}${String(seq).padStart(4, '0')}`;
	}
	return `${prefix}${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}

export const libraryService = {
	async installPluginTables(): Promise<void> {
		for (const stmt of LIBRARY_DDL_STATEMENTS) {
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
		await db.execute(sql.raw('DROP TABLE IF EXISTS `library_loans`;'));
		await db.execute(sql.raw('DROP TABLE IF EXISTS `library_books`;'));
		tablesEnsured = false;
	},

	/**
	 * Upload book cover image or e-book PDF
	 */
	async uploadLibraryAsset(
		tenantId: string,
		kind: 'cover' | 'ebook',
		file: File
	): Promise<{
		success: boolean;
		error?: string;
		url?: string;
		fileName?: string;
	}> {
		await this.autoEnsureTables();

		if (!file || file.size === 0) {
			return { success: false, error: 'Berkas kosong atau tidak dipilih.' };
		}

		const arrayBuffer = await file.arrayBuffer();
		const buffer = Buffer.from(arrayBuffer);

		if (kind === 'ebook') {
			if (file.size > MAX_EBOOK_BYTES) {
				return { success: false, error: 'Ukuran berkas E-Book PDF maksimal 25 MB.' };
			}
			if (!isPdfBuffer(buffer)) {
				return { success: false, error: 'Berkas E-Book harus berupa dokumen PDF asli.' };
			}
			const storagePath = `library/${tenantId}/ebooks/${crypto.randomUUID()}.pdf`;
			const uploaded = await storage.upload({
				path: storagePath,
				buffer,
				mimeType: 'application/pdf',
				visibility: 'public'
			});
			return { success: true, url: uploaded.url, fileName: file.name };
		}

		if (file.size > MAX_COVER_BYTES) {
			return { success: false, error: 'Ukuran sampul buku maksimal 5 MB.' };
		}
		if (!isValidImageBuffer(buffer)) {
			return { success: false, error: 'Format sampul harus berupa JPG, PNG, atau WebP asli.' };
		}
		const mimeType = file.type || 'image/jpeg';
		const ext = detectImageExtension(mimeType, file.name);
		const storagePath = `library/${tenantId}/covers/${crypto.randomUUID()}.${ext}`;
		const uploaded = await storage.upload({
			path: storagePath,
			buffer,
			mimeType,
			visibility: 'public'
		});
		return { success: true, url: uploaded.url, fileName: file.name };
	},

	/**
	 * Public OPAC catalog (100% real data, tenant isolated)
	 */
	async getPublicCatalog(tenantId: string, filters: LibraryCatalogFilters = {}) {
		await this.autoEnsureTables();

		const page = Math.max(1, filters.page || 1);
		const limit = Math.min(48, Math.max(6, filters.limit || 12));
		const offset = (page - 1) * limit;

		const [statsRow] = await db
			.select({
				totalTitles: sql<number>`count(*)`,
				totalEbooks: sql<number>`sum(case when ${libraryBooks.bookType} in ('ebook','both') then 1 else 0 end)`,
				totalAvailableCopies: sql<number>`coalesce(sum(${libraryBooks.availableCopies}), 0)`
			})
			.from(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.isPublic, true)));

		const categoryRows = await db
			.selectDistinct({ category: libraryBooks.category })
			.from(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.isPublic, true)))
			.orderBy(asc(libraryBooks.category));

		const conditions = [eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.isPublic, true)];
		if (filters.category && filters.category !== 'all') {
			conditions.push(eq(libraryBooks.category, filters.category));
		}
		if (filters.bookType && filters.bookType !== 'all' && VALID_BOOK_TYPES.has(filters.bookType)) {
			conditions.push(eq(libraryBooks.bookType, filters.bookType));
		}
		if (filters.search && filters.search.trim().length > 0) {
			const q = `%${filters.search.trim()}%`;
			conditions.push(
				or(
					like(libraryBooks.title, q),
					like(libraryBooks.author, q),
					like(libraryBooks.bookCode, q),
					like(libraryBooks.isbn, q),
					like(libraryBooks.publisher, q)
				)!
			);
		}

		const whereClause = and(...conditions);

		const [{ count: filteredCount }] = await db
			.select({ count: sql<number>`count(*)` })
			.from(libraryBooks)
			.where(whereClause);

		const books = await db
			.select()
			.from(libraryBooks)
			.where(whereClause)
			.orderBy(desc(libraryBooks.createdAt), asc(libraryBooks.title))
			.limit(limit)
			.offset(offset);

		return {
			stats: {
				totalTitles: Number(statsRow?.totalTitles) || 0,
				totalEbooks: Number(statsRow?.totalEbooks) || 0,
				totalAvailableCopies: Number(statsRow?.totalAvailableCopies) || 0
			},
			categories: categoryRows.map((r) => r.category).filter(Boolean),
			books,
			pagination: {
				page,
				limit,
				total: Number(filteredCount) || 0,
				totalPages: Math.max(1, Math.ceil((Number(filteredCount) || 0) / limit))
			}
		};
	},

	/**
	 * Admin overview: real KPIs, filtered books, filtered loans, loanable book options
	 */
	async getAdminOverview(tenantId: string, filters: LibraryAdminFilters = {}) {
		await this.autoEnsureTables();

		const bookPage = Math.max(1, filters.bookPage || 1);
		const bookLimit = Math.min(100, Math.max(5, filters.bookLimit || 20));
		const bookOffset = (bookPage - 1) * bookLimit;

		const loanPage = Math.max(1, filters.loanPage || 1);
		const loanLimit = Math.min(100, Math.max(5, filters.loanLimit || 20));
		const loanOffset = (loanPage - 1) * loanLimit;

		const today = getTodayDateString();

		const [bookStats] = await db
			.select({
				totalTitles: sql<number>`count(*)`,
				totalEbooks: sql<number>`sum(case when ${libraryBooks.bookType} in ('ebook','both') then 1 else 0 end)`
			})
			.from(libraryBooks)
			.where(eq(libraryBooks.tenantId, tenantId));

		const [loanStats] = await db
			.select({
				activeLoans: sql<number>`sum(case when ${libraryLoans.status} = 'borrowed' then 1 else 0 end)`,
				overdueLoans: sql<number>`sum(case when ${libraryLoans.status} = 'borrowed' and ${libraryLoans.dueDate} < ${today} then 1 else 0 end)`
			})
			.from(libraryLoans)
			.where(eq(libraryLoans.tenantId, tenantId));

		const kpi = {
			totalTitles: Number(bookStats?.totalTitles) || 0,
			totalEbooks: Number(bookStats?.totalEbooks) || 0,
			activeLoans: Number(loanStats?.activeLoans) || 0,
			overdueLoans: Number(loanStats?.overdueLoans) || 0
		};

		// Filtered books
		const bookConditions = [eq(libraryBooks.tenantId, tenantId)];
		if (filters.category && filters.category !== 'all') {
			bookConditions.push(eq(libraryBooks.category, filters.category));
		}
		if (filters.bookType && filters.bookType !== 'all' && VALID_BOOK_TYPES.has(filters.bookType)) {
			bookConditions.push(eq(libraryBooks.bookType, filters.bookType));
		}
		if (filters.bookSearch && filters.bookSearch.trim().length > 0) {
			const q = `%${filters.bookSearch.trim()}%`;
			bookConditions.push(
				or(
					like(libraryBooks.title, q),
					like(libraryBooks.author, q),
					like(libraryBooks.bookCode, q),
					like(libraryBooks.isbn, q)
				)!
			);
		}
		const bookWhere = and(...bookConditions);

		const [{ count: filteredBooksCount }] = await db
			.select({ count: sql<number>`count(*)` })
			.from(libraryBooks)
			.where(bookWhere);

		const books = await db
			.select()
			.from(libraryBooks)
			.where(bookWhere)
			.orderBy(desc(libraryBooks.createdAt), asc(libraryBooks.title))
			.limit(bookLimit)
			.offset(bookOffset);

		const categoryRows = await db
			.selectDistinct({ category: libraryBooks.category })
			.from(libraryBooks)
			.where(eq(libraryBooks.tenantId, tenantId))
			.orderBy(asc(libraryBooks.category));

		// Loanable books for quick loan creation modal
		const loanableBooks = await db
			.select({
				id: libraryBooks.id,
				bookCode: libraryBooks.bookCode,
				title: libraryBooks.title,
				availableCopies: libraryBooks.availableCopies
			})
			.from(libraryBooks)
			.where(
				and(
					eq(libraryBooks.tenantId, tenantId),
					gt(libraryBooks.availableCopies, 0),
					ne(libraryBooks.bookType, 'ebook')
				)
			)
			.orderBy(asc(libraryBooks.title));

		// Filtered loans
		const loanConditions = [eq(libraryLoans.tenantId, tenantId)];
		if (filters.loanStatus === 'overdue') {
			loanConditions.push(eq(libraryLoans.status, 'borrowed'));
			loanConditions.push(sql`${libraryLoans.dueDate} < ${today}`);
		} else if (
			filters.loanStatus &&
			filters.loanStatus !== 'all' &&
			VALID_LOAN_STATUSES.has(filters.loanStatus)
		) {
			loanConditions.push(eq(libraryLoans.status, filters.loanStatus));
		}
		if (filters.loanSearch && filters.loanSearch.trim().length > 0) {
			const q = `%${filters.loanSearch.trim()}%`;
			loanConditions.push(
				or(
					like(libraryLoans.borrowerName, q),
					like(libraryLoans.loanCode, q),
					like(libraryLoans.borrowerIdentifier, q),
					like(libraryLoans.borrowerClass, q)
				)!
			);
		}
		const loanWhere = and(...loanConditions);

		const [{ count: filteredLoansCount }] = await db
			.select({ count: sql<number>`count(*)` })
			.from(libraryLoans)
			.where(loanWhere);

		const loanRows = await db
			.select({
				loan: libraryLoans,
				bookTitle: libraryBooks.title,
				bookCode: libraryBooks.bookCode
			})
			.from(libraryLoans)
			.innerJoin(libraryBooks, eq(libraryLoans.bookId, libraryBooks.id))
			.where(loanWhere)
			.orderBy(desc(libraryLoans.createdAt))
			.limit(loanLimit)
			.offset(loanOffset);

		const loans: LibraryLoanWithBook[] = loanRows.map(({ loan, bookTitle, bookCode }) => {
			const overdueDays = computeOverdueDays(loan.dueDate, loan.status);
			return {
				...loan,
				bookTitle,
				bookCode,
				isOverdue: overdueDays > 0,
				overdueDays
			};
		});

		return {
			kpi,
			books,
			loans,
			availableCategories: categoryRows.map((r) => r.category).filter(Boolean),
			loanableBooks,
			bookPagination: {
				page: bookPage,
				limit: bookLimit,
				total: Number(filteredBooksCount) || 0,
				totalPages: Math.max(1, Math.ceil((Number(filteredBooksCount) || 0) / bookLimit))
			},
			loanPagination: {
				page: loanPage,
				limit: loanLimit,
				total: Number(filteredLoansCount) || 0,
				totalPages: Math.max(1, Math.ceil((Number(filteredLoansCount) || 0) / loanLimit))
			}
		};
	},

	async createBook(
		tenantId: string,
		input: LibraryBookInput,
		userId: string,
		event?: RequestEvent
	): Promise<{ success: boolean; error?: string; book?: LibraryBook }> {
		await this.autoEnsureTables();

		const title = input.title.trim();
		const author = input.author.trim();
		const category = input.category.trim() || 'Umum';
		if (!title || !author) {
			return { success: false, error: 'Judul buku dan pengarang wajib diisi.' };
		}

		const bookType: LibraryBookType = VALID_BOOK_TYPES.has(input.bookType)
			? input.bookType
			: 'physical';

		const rawCode = (input.bookCode || '').trim().toUpperCase();
		const bookCode = rawCode || (await generateSequentialBookCode(tenantId));

		const [dupCode] = await db
			.select({ id: libraryBooks.id })
			.from(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.bookCode, bookCode)))
			.limit(1);

		if (dupCode) {
			return { success: false, error: `Kode buku ${bookCode} sudah digunakan.` };
		}

		const totalCopies =
			bookType === 'ebook' ? 0 : Math.max(1, Math.floor(Number(input.totalCopies) || 1));
		const availableCopies =
			bookType === 'ebook'
				? 0
				: Math.min(
						totalCopies,
						Math.max(0, Math.floor(Number(input.availableCopies ?? totalCopies)))
					);

		const id = crypto.randomUUID();
		const now = new Date();

		await db.insert(libraryBooks).values({
			id,
			tenantId,
			bookCode,
			isbn: input.isbn?.trim() || null,
			title,
			author,
			publisher: input.publisher?.trim() || null,
			publishYear:
				typeof input.publishYear === 'number' && !Number.isNaN(input.publishYear)
					? input.publishYear
					: null,
			category,
			bookType,
			shelfLocation: input.shelfLocation?.trim() || null,
			totalCopies,
			availableCopies,
			coverUrl: input.coverUrl?.trim() || null,
			ebookUrl: input.ebookUrl?.trim() || null,
			description: input.description?.trim() || null,
			isPublic: input.isPublic ?? true,
			createdAt: now,
			updatedAt: now
		});

		await logActivity({
			userId,
			tenantId,
			action: 'library.book_create',
			entity: 'library_books',
			details: `Menambahkan koleksi buku: ${title} (${bookCode})`,
			event
		});

		const [created] = await db
			.select()
			.from(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, id)))
			.limit(1);

		return { success: true, book: created };
	},

	async updateBook(
		tenantId: string,
		bookId: string,
		input: Partial<LibraryBookInput>,
		userId: string,
		event?: RequestEvent
	): Promise<{ success: boolean; error?: string; book?: LibraryBook }> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, bookId)))
			.limit(1);

		if (!existing) {
			return { success: false, error: 'Buku tidak ditemukan.' };
		}

		const updates: Partial<typeof libraryBooks.$inferInsert> = {
			updatedAt: new Date()
		};

		if (input.bookCode !== undefined && input.bookCode.trim()) {
			updates.bookCode = input.bookCode.trim().toUpperCase();
		}
		if (input.isbn !== undefined) updates.isbn = input.isbn.trim() || null;
		if (input.title !== undefined && input.title.trim()) updates.title = input.title.trim();
		if (input.author !== undefined && input.author.trim()) updates.author = input.author.trim();
		if (input.publisher !== undefined) updates.publisher = input.publisher.trim() || null;
		if (input.publishYear !== undefined) {
			updates.publishYear =
				typeof input.publishYear === 'number' && !Number.isNaN(input.publishYear)
					? input.publishYear
					: null;
		}
		if (input.category !== undefined && input.category.trim()) {
			updates.category = input.category.trim();
		}
		if (input.bookType !== undefined && VALID_BOOK_TYPES.has(input.bookType)) {
			updates.bookType = input.bookType;
		}
		if (input.shelfLocation !== undefined) {
			updates.shelfLocation = input.shelfLocation.trim() || null;
		}
		if (input.totalCopies !== undefined) {
			const nextTotal = Math.max(0, Math.floor(Number(input.totalCopies) || 0));
			const diff = nextTotal - existing.totalCopies;
			updates.totalCopies = nextTotal;
			updates.availableCopies = Math.min(nextTotal, Math.max(0, existing.availableCopies + diff));
		}
		if (input.coverUrl !== undefined) updates.coverUrl = input.coverUrl.trim() || null;
		if (input.ebookUrl !== undefined) updates.ebookUrl = input.ebookUrl.trim() || null;
		if (input.description !== undefined) updates.description = input.description.trim() || null;
		if (input.isPublic !== undefined) updates.isPublic = input.isPublic;

		await db
			.update(libraryBooks)
			.set(updates)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, bookId)));

		await logActivity({
			userId,
			tenantId,
			action: 'library.book_update',
			entity: 'library_books',
			details: `Memperbarui data buku: ${updates.title || existing.title}`,
			event
		});

		const [updated] = await db
			.select()
			.from(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, bookId)))
			.limit(1);

		return { success: true, book: updated };
	},

	async deleteBook(
		tenantId: string,
		bookId: string,
		userId: string,
		event?: RequestEvent
	): Promise<boolean> {
		await this.autoEnsureTables();

		const [existing] = await db
			.select()
			.from(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, bookId)))
			.limit(1);

		if (!existing) return false;

		await db
			.delete(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, bookId)));

		await logActivity({
			userId,
			tenantId,
			action: 'library.book_delete',
			entity: 'library_books',
			details: `Menghapus buku: ${existing.title} (${existing.bookCode})`,
			event
		});

		return true;
	},

	async createLoan(
		tenantId: string,
		input: LibraryLoanInput,
		userId: string,
		event?: RequestEvent
	): Promise<{ success: boolean; error?: string; loan?: LibraryLoan }> {
		await this.autoEnsureTables();

		const borrowerName = input.borrowerName.trim();
		if (!input.bookId || !borrowerName || !input.borrowedAt || !input.dueDate) {
			return {
				success: false,
				error: 'Buku, nama peminjam, tanggal pinjam, dan jatuh tempo wajib diisi.'
			};
		}

		const [book] = await db
			.select()
			.from(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, input.bookId)))
			.limit(1);

		if (!book) {
			return { success: false, error: 'Buku tidak ditemukan.' };
		}

		if (book.bookType === 'ebook') {
			return { success: false, error: 'Buku tipe E-Book PDF tidak memerlukan peminjaman fisik.' };
		}

		if (book.availableCopies <= 0) {
			return {
				success: false,
				error: `Stok eksemplar "${book.title}" sedang habis dipinjam.`
			};
		}

		const id = crypto.randomUUID();
		const loanCode = await generateSequentialLoanCode(tenantId);
		const now = new Date();

		await db.insert(libraryLoans).values({
			id,
			tenantId,
			bookId: book.id,
			loanCode,
			borrowerName,
			borrowerIdentifier: input.borrowerIdentifier?.trim() || null,
			borrowerClass: input.borrowerClass?.trim() || null,
			borrowerPhone: input.borrowerPhone?.trim() || null,
			borrowedAt: input.borrowedAt,
			dueDate: input.dueDate,
			status: 'borrowed',
			notes: input.notes?.trim() || null,
			handledBy: userId,
			createdAt: now,
			updatedAt: now
		});

		await db
			.update(libraryBooks)
			.set({
				availableCopies: Math.max(0, book.availableCopies - 1),
				updatedAt: now
			})
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, book.id)));

		await logActivity({
			userId,
			tenantId,
			action: 'library.loan_create',
			entity: 'library_loans',
			details: `Peminjaman ${loanCode}: ${book.title} oleh ${borrowerName}`,
			event
		});

		const [created] = await db
			.select()
			.from(libraryLoans)
			.where(and(eq(libraryLoans.tenantId, tenantId), eq(libraryLoans.id, id)))
			.limit(1);

		return { success: true, loan: created };
	},

	async returnLoan(
		tenantId: string,
		loanId: string,
		userId: string,
		event?: RequestEvent
	): Promise<{ success: boolean; error?: string }> {
		await this.autoEnsureTables();

		const [loan] = await db
			.select()
			.from(libraryLoans)
			.where(and(eq(libraryLoans.tenantId, tenantId), eq(libraryLoans.id, loanId)))
			.limit(1);

		if (!loan) return { success: false, error: 'Transaksi peminjaman tidak ditemukan.' };
		if (loan.status === 'returned') {
			return { success: false, error: 'Buku sudah dikembalikan sebelumnya.' };
		}

		const today = getTodayDateString();
		const now = new Date();

		await db
			.update(libraryLoans)
			.set({
				status: 'returned',
				returnedAt: today,
				handledBy: userId,
				updatedAt: now
			})
			.where(and(eq(libraryLoans.tenantId, tenantId), eq(libraryLoans.id, loan.id)));

		const [book] = await db
			.select()
			.from(libraryBooks)
			.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, loan.bookId)))
			.limit(1);

		if (book) {
			await db
				.update(libraryBooks)
				.set({
					availableCopies: Math.min(book.totalCopies, book.availableCopies + 1),
					updatedAt: now
				})
				.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, book.id)));
		}

		await logActivity({
			userId,
			tenantId,
			action: 'library.loan_return',
			entity: 'library_loans',
			details: `Pengembalian buku ${loan.loanCode} oleh ${loan.borrowerName}`,
			event
		});

		return { success: true };
	},

	async markLoanLost(
		tenantId: string,
		loanId: string,
		userId: string,
		event?: RequestEvent
	): Promise<boolean> {
		await this.autoEnsureTables();

		const [loan] = await db
			.select()
			.from(libraryLoans)
			.where(and(eq(libraryLoans.tenantId, tenantId), eq(libraryLoans.id, loanId)))
			.limit(1);

		if (!loan) return false;

		await db
			.update(libraryLoans)
			.set({
				status: 'lost',
				handledBy: userId,
				updatedAt: new Date()
			})
			.where(and(eq(libraryLoans.tenantId, tenantId), eq(libraryLoans.id, loan.id)));

		await logActivity({
			userId,
			tenantId,
			action: 'library.loan_lost',
			entity: 'library_loans',
			details: `Menandai peminjaman ${loan.loanCode} sebagai hilang`,
			event
		});

		return true;
	},

	async deleteLoan(
		tenantId: string,
		loanId: string,
		userId: string,
		event?: RequestEvent
	): Promise<boolean> {
		await this.autoEnsureTables();

		const [loan] = await db
			.select()
			.from(libraryLoans)
			.where(and(eq(libraryLoans.tenantId, tenantId), eq(libraryLoans.id, loanId)))
			.limit(1);

		if (!loan) return false;

		if (loan.status === 'borrowed') {
			const [book] = await db
				.select()
				.from(libraryBooks)
				.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, loan.bookId)))
				.limit(1);

			if (book) {
				await db
					.update(libraryBooks)
					.set({
						availableCopies: Math.min(book.totalCopies, book.availableCopies + 1),
						updatedAt: new Date()
					})
					.where(and(eq(libraryBooks.tenantId, tenantId), eq(libraryBooks.id, book.id)));
			}
		}

		await db
			.delete(libraryLoans)
			.where(and(eq(libraryLoans.tenantId, tenantId), eq(libraryLoans.id, loan.id)));

		await logActivity({
			userId,
			tenantId,
			action: 'library.loan_delete',
			entity: 'library_loans',
			details: `Menghapus catatan peminjaman ${loan.loanCode} (${loan.borrowerName})`,
			event
		});

		return true;
	},

	async exportBooksCsv(tenantId: string, userId?: string, event?: RequestEvent): Promise<string> {
		await this.autoEnsureTables();

		const rows = await db
			.select()
			.from(libraryBooks)
			.where(eq(libraryBooks.tenantId, tenantId))
			.orderBy(asc(libraryBooks.bookCode));

		const headers = [
			'Kode Buku',
			'ISBN',
			'Judul Buku',
			'Pengarang',
			'Penerbit',
			'Tahun Terbit',
			'Kategori',
			'Jenis Koleksi',
			'Lokasi Rak',
			'Total Eksemplar',
			'Tersedia',
			'Tautan E-Book',
			'Status Publik'
		];

		const csvRows = [headers.map((h) => sanitizeCsvCell(h)).join(',')];
		for (const r of rows) {
			csvRows.push(
				[
					r.bookCode,
					r.isbn || '',
					r.title,
					r.author,
					r.publisher || '',
					r.publishYear ?? '',
					r.category,
					r.bookType,
					r.shelfLocation || '',
					r.totalCopies,
					r.availableCopies,
					r.ebookUrl || '',
					r.isPublic ? 'Publik' : 'Arsip'
				]
					.map((v) => sanitizeCsvCell(v))
					.join(',')
			);
		}

		if (userId) {
			await logActivity({
				userId,
				tenantId,
				action: 'library.export_books_csv',
				entity: 'library_books',
				details: `Mengekspor ${rows.length} data katalog buku perpustakaan ke CSV`,
				event
			});
		}

		return csvRows.join('\r\n');
	},

	async exportLoansCsv(tenantId: string, userId?: string, event?: RequestEvent): Promise<string> {
		await this.autoEnsureTables();

		const rows = await db
			.select({
				loan: libraryLoans,
				bookTitle: libraryBooks.title,
				bookCode: libraryBooks.bookCode
			})
			.from(libraryLoans)
			.innerJoin(libraryBooks, eq(libraryLoans.bookId, libraryBooks.id))
			.where(eq(libraryLoans.tenantId, tenantId))
			.orderBy(desc(libraryLoans.createdAt));

		const headers = [
			'Kode Pinjam',
			'Kode Buku',
			'Judul Buku',
			'Nama Peminjam',
			'NIS / Identitas',
			'Kelas / Unit',
			'No. WhatsApp',
			'Tanggal Pinjam',
			'Jatuh Tempo',
			'Tanggal Kembali',
			'Status',
			'Catatan'
		];

		const csvRows = [headers.map((h) => sanitizeCsvCell(h)).join(',')];
		for (const { loan, bookTitle, bookCode } of rows) {
			csvRows.push(
				[
					loan.loanCode,
					bookCode,
					bookTitle,
					loan.borrowerName,
					loan.borrowerIdentifier || '',
					loan.borrowerClass || '',
					loan.borrowerPhone || '',
					loan.borrowedAt,
					loan.dueDate,
					loan.returnedAt || '',
					loan.status,
					loan.notes || ''
				]
					.map((v) => sanitizeCsvCell(v))
					.join(',')
			);
		}

		if (userId) {
			await logActivity({
				userId,
				tenantId,
				action: 'library.export_loans_csv',
				entity: 'library_loans',
				details: `Mengekspor ${rows.length} data sirkulasi peminjaman buku ke CSV`,
				event
			});
		}

		return csvRows.join('\r\n');
	}
};
