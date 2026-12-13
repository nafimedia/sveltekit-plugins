import { documentService } from '$lib/server/services/document.service';
import { requirePermission } from '$lib/server/services/rbac.service';
import { fail, type Actions } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { locals, url } = event;
	const user = locals.user;
	if (!user) return { status: 401 };

	const tenant = locals.tenant;
	const tenantId = tenant?.id || 'tenant-default';

	const search = url.searchParams.get('search') || '';
	const categoryId = url.searchParams.get('categoryId') || 'all';
	const accessLevel = url.searchParams.get('accessLevel') || 'all';
	const status = url.searchParams.get('status') || 'all';
	const year = url.searchParams.get('year') || 'all';
	const page = parseInt(url.searchParams.get('page') || '1', 10);
	const docId = url.searchParams.get('docId') || '';

	let [summary, categories, archiveYears, docsData, selectedDoc] = await Promise.all([
		documentService.getSummary(tenantId),
		documentService.getCategories(tenantId),
		documentService.getArchiveYears(tenantId),
		documentService.getDocuments(tenantId, {
			search,
			categoryId,
			accessLevel,
			status,
			year,
			page,
			limit: 15
		}),
		docId ? documentService.getDocumentById(tenantId, docId) : Promise.resolve(null)
	]);


	return {
		summary,
		categories,
		archiveYears,
		documents: docsData.items,
		pagination: docsData.pagination,
		filters: {
			search,
			categoryId,
			accessLevel,
			status,
			year
		},
		selectedDoc
	};
};

export const actions: Actions = {
	create: async (event) => {
		const { locals, request } = event;
		const user = locals.user;
		if (!user) return fail(401, { error: 'Tidak diizinkan.' });

		const hasPermission = await requirePermission(user.id, 'documents.create');
		if (!hasPermission && user.role !== 'admin') {
			return fail(403, { error: 'Anda tidak memiliki hak akses untuk menambah dokumen.' });
		}

		const tenant = locals.tenant;
		const tenantId = tenant?.id || 'tenant-default';

		const formData = await request.formData();
		const title = formData.get('title')?.toString().trim();
		const documentNumber = formData.get('documentNumber')?.toString().trim() || undefined;
		const categoryId = formData.get('categoryId')?.toString().trim() || undefined;
		const version = formData.get('version')?.toString().trim() || 'v1.0';
		const status = (formData.get('status')?.toString() as 'draft' | 'under_review' | 'effective' | 'archived') || 'effective';
		const accessLevel = (formData.get('accessLevel')?.toString() as 'public' | 'internal' | 'restricted') || 'public';
		const authorDepartment = formData.get('authorDepartment')?.toString().trim() || 'UPTSI UNU Purwokerto';
		const approvedBy = formData.get('approvedBy')?.toString().trim() || undefined;
		const effectiveDate = formData.get('effectiveDate')?.toString() || undefined;
		const reviewCycleMonths = parseInt(formData.get('reviewCycleMonths')?.toString() || '12', 10);
		const fileUrl = formData.get('fileUrl')?.toString().trim() || undefined;
		const fileSize = formData.get('fileSize')?.toString().trim() || undefined;
		const changelog = formData.get('changelog')?.toString().trim() || undefined;
		const tagsRaw = formData.get('tags')?.toString().trim();
		const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [];

		if (!title) {
			return fail(400, { error: 'Judul dokumen wajib diisi.' });
		}

		try {
			const id = await documentService.createDocument(
				tenantId,
				{
					title,
					documentNumber,
					categoryId,
					version,
					status,
					accessLevel,
					authorDepartment,
					approvedBy,
					effectiveDate,
					reviewCycleMonths,
					fileUrl,
					fileSize,
					changelog,
					tags
				},
				user.id,
				event
			);

			return { success: true, id };
		} catch (err: unknown) {
			return fail(500, { error: (err as Error).message || 'Gagal menyimpan dokumen.' });
		}
	},

	update: async (event) => {
		const { locals, request } = event;
		const user = locals.user;
		if (!user) return fail(401, { error: 'Tidak diizinkan.' });

		const hasPermission = await requirePermission(user.id, 'documents.edit');
		if (!hasPermission && user.role !== 'admin') {
			return fail(403, { error: 'Anda tidak memiliki hak akses untuk mengubah dokumen.' });
		}

		const tenant = locals.tenant;
		const tenantId = tenant?.id || 'tenant-default';

		const formData = await request.formData();
		const id = formData.get('id')?.toString();
		if (!id) return fail(400, { error: 'ID Dokumen tidak valid.' });

		const title = formData.get('title')?.toString().trim();
		const documentNumber = formData.get('documentNumber')?.toString().trim() || '';
		const categoryId = formData.get('categoryId')?.toString().trim() || '';
		const status = formData.get('status')?.toString() as 'draft' | 'under_review' | 'effective' | 'archived';
		const accessLevel = formData.get('accessLevel')?.toString() as 'public' | 'internal' | 'restricted';
		const authorDepartment = formData.get('authorDepartment')?.toString().trim() || '';
		const approvedBy = formData.get('approvedBy')?.toString().trim() || '';
		const effectiveDate = formData.get('effectiveDate')?.toString() || '';
		const reviewCycleMonths = parseInt(formData.get('reviewCycleMonths')?.toString() || '12', 10);
		const fileUrl = formData.get('fileUrl')?.toString().trim() || '';
		const fileSize = formData.get('fileSize')?.toString().trim() || '';
		const tagsRaw = formData.get('tags')?.toString().trim();
		const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [];

		if (!title) {
			return fail(400, { error: 'Judul dokumen wajib diisi.' });
		}

		try {
			await documentService.updateDocument(
				tenantId,
				id,
				{
					title,
					documentNumber,
					categoryId,
					status,
					accessLevel,
					authorDepartment,
					approvedBy,
					effectiveDate,
					reviewCycleMonths,
					fileUrl,
					fileSize,
					tags
				},
				user.id,
				event
			);

			return { success: true };
		} catch (err: unknown) {
			return fail(500, { error: (err as Error).message || 'Gagal memperbarui dokumen.' });
		}
	},

	bumpVersion: async (event) => {
		const { locals, request } = event;
		const user = locals.user;
		if (!user) return fail(401, { error: 'Tidak diizinkan.' });

		const hasPermission = await requirePermission(user.id, 'documents.edit');
		if (!hasPermission && user.role !== 'admin') {
			return fail(403, { error: 'Anda tidak memiliki hak akses untuk merevisi dokumen.' });
		}

		const tenant = locals.tenant;
		const tenantId = tenant?.id || 'tenant-default';

		const formData = await request.formData();
		const id = formData.get('id')?.toString();
		const newVersion = formData.get('newVersion')?.toString().trim();
		const changelogNote = formData.get('changelogNote')?.toString().trim();
		const fileUrl = formData.get('fileUrl')?.toString().trim() || undefined;
		const fileSize = formData.get('fileSize')?.toString().trim() || undefined;

		if (!id || !newVersion || !changelogNote) {
			return fail(400, { error: 'Nomor versi baru dan catatan revisi wajib diisi.' });
		}

		try {
			await documentService.bumpVersion(
				tenantId,
				id,
				newVersion,
				changelogNote,
				fileUrl,
				fileSize,
				user.id,
				event
			);
			return { success: true };
		} catch (err: unknown) {
			return fail(500, { error: (err as Error).message || 'Gagal menaikkan versi dokumen.' });
		}
	},

	delete: async (event) => {
		const { locals, request } = event;
		const user = locals.user;
		if (!user) return fail(401, { error: 'Tidak diizinkan.' });

		const hasPermission = await requirePermission(user.id, 'documents.delete');
		if (!hasPermission && user.role !== 'admin') {
			return fail(403, { error: 'Anda tidak memiliki hak akses untuk menghapus dokumen.' });
		}

		const tenant = locals.tenant;
		const tenantId = tenant?.id || 'tenant-default';

		const formData = await request.formData();
		const id = formData.get('id')?.toString();
		if (!id) return fail(400, { error: 'ID Dokumen tidak valid.' });

		try {
			await documentService.deleteDocument(tenantId, id, user.id, event);
			return { success: true };
		} catch (err: unknown) {
			return fail(500, { error: (err as Error).message || 'Gagal menghapus dokumen.' });
		}
	},

	exportCsv: async (event) => {
		const { locals } = event;
		const user = locals.user;
		if (!user) return fail(401, { error: 'Tidak diizinkan.' });

		const tenant = locals.tenant;
		const tenantId = tenant?.id || 'tenant-default';

		try {
			const csv = await documentService.exportCsv(tenantId);
			return { success: true, csv };
		} catch (err: unknown) {
			return fail(500, { error: (err as Error).message || 'Gagal mengekspor data dokumen.' });
		}
	},

	seedFase2: async (event) => {
		const { locals } = event;
		const user = locals.user;
		if (!user) return fail(401, { error: 'Tidak diizinkan.' });

		const hasPermission = await requirePermission(user.id, 'documents.create');
		if (!hasPermission && user.role !== 'admin') {
			return fail(403, { error: 'Anda tidak memiliki hak akses untuk memuat template dokumen.' });
		}

		const tenant = locals.tenant;
		const tenantId = tenant?.id || 'tenant-default';

		try {
			const count = await documentService.seedFase2Documents(tenantId);
			return { success: true, seededCount: count };
		} catch (err: any) {
			return fail(500, { error: err.message || 'Gagal memuat template dokumen Fase 2.' });
		}
	}
};
