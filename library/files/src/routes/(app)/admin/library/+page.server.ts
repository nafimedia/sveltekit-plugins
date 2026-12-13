import type { PageServerLoad, Actions } from './$types';
import { error, fail, redirect } from '@sveltejs/kit';
import {
	libraryService,
	type LibraryBookType,
	type LibraryLoanStatus
} from '$lib/server/services/library.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	if (locals.user.role !== 'admin') {
		throw error(403, 'Akses Ditolak');
	}

	const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';
	const isEn = locals.locale === 'en';

	if (!(await moduleService.isModuleInstalled('library'))) {
		throw error(
			403,
			isEn
				? 'Digital Library plugin is not installed on this system.'
				: 'Plugin Perpustakaan Digital belum dipasang di sistem ini.'
		);
	}

	if (!(await moduleService.isModuleActive('library', tenantId))) {
		throw error(
			403,
			isEn
				? 'Digital Library module is currently disabled by System Administrator.'
				: 'Modul Perpustakaan Digital sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}

	const bookPage = Math.max(1, Number(url.searchParams.get('bookPage')) || 1);
	const bookLimit = Math.min(100, Math.max(5, Number(url.searchParams.get('bookLimit')) || 20));
	const category = url.searchParams.get('category') || 'all';
	const bookType = (url.searchParams.get('bookType') || 'all') as LibraryBookType | 'all';
	const bookSearch = url.searchParams.get('bookSearch') || '';

	const loanPage = Math.max(1, Number(url.searchParams.get('loanPage')) || 1);
	const loanLimit = Math.min(100, Math.max(5, Number(url.searchParams.get('loanLimit')) || 20));
	const loanStatus = (url.searchParams.get('loanStatus') || 'all') as
		| LibraryLoanStatus
		| 'overdue'
		| 'all';
	const loanSearch = url.searchParams.get('loanSearch') || '';

	const overview = await libraryService.getAdminOverview(tenantId, {
		bookPage,
		bookLimit,
		category,
		bookType,
		bookSearch,
		loanPage,
		loanLimit,
		loanStatus,
		loanSearch
	});

	const tenantSettings = tenantService.parseTenantSettings(locals.tenant?.settings);
	const domainLandingPaths =
		tenantSettings.domainLandingPaths &&
		typeof tenantSettings.domainLandingPaths === 'object' &&
		!Array.isArray(tenantSettings.domainLandingPaths)
			? (tenantSettings.domainLandingPaths as Record<string, string>)
			: {};

	return {
		...overview,
		portalConfig: {
			landingPath: typeof tenantSettings.landingPath === 'string' ? tenantSettings.landingPath : '',
			librarySubdomains: Object.entries(domainLandingPaths)
				.filter(([, target]) => target === '/perpustakaan')
				.map(([domain]) => domain)
		},
		filters: {
			bookPage,
			bookLimit,
			category,
			bookType,
			bookSearch,
			loanPage,
			loanLimit,
			loanStatus,
			loanSearch
		}
	};
};

export const actions: Actions = {
	createBook: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const yearRaw = fd.get('publishYear')?.toString()?.trim() || '';
		const publishYear = yearRaw ? Number(yearRaw) : null;

		const result = await libraryService.createBook(
			tenantId,
			{
				bookCode: fd.get('bookCode')?.toString() || '',
				isbn: fd.get('isbn')?.toString() || '',
				title: fd.get('title')?.toString() || '',
				author: fd.get('author')?.toString() || '',
				publisher: fd.get('publisher')?.toString() || '',
				publishYear: publishYear && !Number.isNaN(publishYear) ? publishYear : null,
				category: fd.get('category')?.toString() || 'Umum',
				bookType: (fd.get('bookType')?.toString() || 'physical') as LibraryBookType,
				shelfLocation: fd.get('shelfLocation')?.toString() || '',
				totalCopies: Number(fd.get('totalCopies')?.toString() || '1'),
				coverUrl: fd.get('coverUrl')?.toString() || '',
				ebookUrl: fd.get('ebookUrl')?.toString() || '',
				description: fd.get('description')?.toString() || '',
				isPublic: fd.get('isPublic') === 'on' || fd.get('isPublic') === 'true'
			},
			locals.user.id,
			event
		);

		if (!result.success) {
			return fail(400, { error: result.error || 'Gagal menyimpan buku.' });
		}
		return { success: true };
	},

	updateBook: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const bookId = fd.get('bookId')?.toString() || '';
		if (!bookId) return fail(400, { error: 'ID buku wajib diisi.' });

		const yearRaw = fd.get('publishYear')?.toString()?.trim() || '';
		const publishYear = yearRaw ? Number(yearRaw) : null;

		const result = await libraryService.updateBook(
			tenantId,
			bookId,
			{
				bookCode: fd.get('bookCode')?.toString() || '',
				isbn: fd.get('isbn')?.toString() || '',
				title: fd.get('title')?.toString() || '',
				author: fd.get('author')?.toString() || '',
				publisher: fd.get('publisher')?.toString() || '',
				publishYear: publishYear && !Number.isNaN(publishYear) ? publishYear : null,
				category: fd.get('category')?.toString() || 'Umum',
				bookType: (fd.get('bookType')?.toString() || 'physical') as LibraryBookType,
				shelfLocation: fd.get('shelfLocation')?.toString() || '',
				totalCopies: Number(fd.get('totalCopies')?.toString() || '1'),
				coverUrl: fd.get('coverUrl')?.toString() || '',
				ebookUrl: fd.get('ebookUrl')?.toString() || '',
				description: fd.get('description')?.toString() || '',
				isPublic: fd.get('isPublic') === 'on' || fd.get('isPublic') === 'true'
			},
			locals.user.id,
			event
		);

		if (!result.success) {
			return fail(400, { error: result.error || 'Gagal memperbarui buku.' });
		}
		return { success: true };
	},

	deleteBook: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const bookId = fd.get('bookId')?.toString() || '';
		if (!bookId) return fail(400, { error: 'ID buku wajib diisi.' });

		const ok = await libraryService.deleteBook(tenantId, bookId, locals.user.id, event);
		if (!ok) return fail(404, { error: 'Buku tidak ditemukan.' });
		return { success: true };
	},

	createLoan: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const result = await libraryService.createLoan(
			tenantId,
			{
				bookId: fd.get('bookId')?.toString() || '',
				borrowerName: fd.get('borrowerName')?.toString() || '',
				borrowerIdentifier: fd.get('borrowerIdentifier')?.toString() || '',
				borrowerClass: fd.get('borrowerClass')?.toString() || '',
				borrowerPhone: fd.get('borrowerPhone')?.toString() || '',
				borrowedAt: fd.get('borrowedAt')?.toString() || '',
				dueDate: fd.get('dueDate')?.toString() || '',
				notes: fd.get('notes')?.toString() || ''
			},
			locals.user.id,
			event
		);

		if (!result.success) {
			return fail(400, { error: result.error || 'Gagal mencatat peminjaman.' });
		}
		return { success: true };
	},

	returnLoan: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const loanId = fd.get('loanId')?.toString() || '';
		if (!loanId) return fail(400, { error: 'ID peminjaman wajib diisi.' });

		const result = await libraryService.returnLoan(tenantId, loanId, locals.user.id, event);
		if (!result.success) {
			return fail(400, { error: result.error || 'Gagal memproses pengembalian.' });
		}
		return { success: true };
	},

	markLost: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const loanId = fd.get('loanId')?.toString() || '';
		if (!loanId) return fail(400, { error: 'ID peminjaman wajib diisi.' });

		const ok = await libraryService.markLoanLost(tenantId, loanId, locals.user.id, event);
		if (!ok) return fail(404, { error: 'Transaksi peminjaman tidak ditemukan.' });
		return { success: true };
	},

	deleteLoan: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const loanId = fd.get('loanId')?.toString() || '';
		if (!loanId) return fail(400, { error: 'ID peminjaman wajib diisi.' });

		const ok = await libraryService.deleteLoan(tenantId, loanId, locals.user.id, event);
		if (!ok) return fail(404, { error: 'Transaksi peminjaman tidak ditemukan.' });
		return { success: true };
	},

	saveTenantLanding: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const useLibraryAsHome = fd.get('useLibraryAsHome')?.toString() === 'true';

		await tenantService.updateBranding(
			tenantId,
			{ settings: { landingPath: useLibraryAsHome ? '/perpustakaan' : '' } },
			locals.user.id,
			event
		);

		return { success: true };
	},

	addLibraryDomainRoute: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const rawDomain = fd.get('domain')?.toString() || '';
		const cleanDomain = rawDomain
			.trim()
			.toLowerCase()
			.replace(/^https?:\/\//, '')
			.replace(/\/.*$/, '')
			.split(':')[0];

		if (
			!cleanDomain ||
			!cleanDomain.includes('.') ||
			cleanDomain.includes(' ') ||
			cleanDomain.startsWith('.') ||
			cleanDomain.endsWith('.')
		) {
			return fail(400, { error: 'Format domain tidak valid (contoh: perpus.mabirhud.sch.id).' });
		}

		const tenant = await tenantService.getTenantById(tenantId);
		const existingSettings = tenantService.parseTenantSettings(
			tenant?.settings ?? locals.tenant?.settings
		);
		const existingMap =
			existingSettings.domainLandingPaths &&
			typeof existingSettings.domainLandingPaths === 'object' &&
			!Array.isArray(existingSettings.domainLandingPaths)
				? (existingSettings.domainLandingPaths as Record<string, string>)
				: {};

		await tenantService.updateBranding(
			tenantId,
			{ settings: { domainLandingPaths: { ...existingMap, [cleanDomain]: '/perpustakaan' } } },
			locals.user.id,
			event
		);

		return { success: true };
	},

	removeLibraryDomainRoute: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const cleanDomain = (fd.get('domain')?.toString() || '').trim().toLowerCase();
		if (!cleanDomain) {
			return fail(400, { error: 'Domain wajib diisi.' });
		}

		const tenant = await tenantService.getTenantById(tenantId);
		const existingSettings = tenantService.parseTenantSettings(
			tenant?.settings ?? locals.tenant?.settings
		);
		const existingMap =
			existingSettings.domainLandingPaths &&
			typeof existingSettings.domainLandingPaths === 'object' &&
			!Array.isArray(existingSettings.domainLandingPaths)
				? { ...(existingSettings.domainLandingPaths as Record<string, string>) }
				: {};

		delete existingMap[cleanDomain];

		await tenantService.updateBranding(
			tenantId,
			{ settings: { domainLandingPaths: existingMap } },
			locals.user.id,
			event
		);

		return { success: true };
	}
};
