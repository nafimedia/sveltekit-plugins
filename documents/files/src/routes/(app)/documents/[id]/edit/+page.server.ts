import { documentService } from '$lib/server/services/document.service';
import { requirePermission } from '$lib/server/services/rbac.service';
import { fail, redirect, error, type Actions } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { locals, params, url } = event;
	const user = locals.user;
	if (!user) throw redirect(303, '/login');

	const hasPermission = await requirePermission(user.id, 'documents.edit');
	if (!hasPermission && user.role !== 'admin') {
		throw redirect(303, '/documents');
	}

	const tenant = locals.tenant;
	const tenantId = tenant?.id || 'tenant-default';
	const docId = params.id;
	if (!docId) {
		throw error(404, 'ID dokumen tidak ditemukan.');
	}

	const [document, categories] = await Promise.all([
		documentService.getDocumentById(tenantId, docId),
		documentService.getCategories(tenantId)
	]);

	if (!document) {
		throw error(404, 'Dokumen tata kelola tidak ditemukan.');
	}

	const justCreated = url.searchParams.get('created') === '1';

	return {
		document,
		categories,
		justCreated
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { locals, params, request } = event;
		const user = locals.user;
		if (!user) return fail(401, { error: 'Tidak diizinkan.' });

		const hasPermission = await requirePermission(user.id, 'documents.edit');
		if (!hasPermission && user.role !== 'admin') {
			return fail(403, { error: 'Anda tidak memiliki hak akses untuk mengedit dokumen.' });
		}

		const tenantId = locals.tenant?.id || 'tenant-default';
		const docId = params.id;
		if (!docId) {
			return fail(400, { error: 'ID dokumen tidak valid.' });
		}

		const formData = await request.formData();
		const title = formData.get('title')?.toString().trim();
		const coverSubtitle = formData.get('coverSubtitle')?.toString().trim() || null;
		const documentNumber = formData.get('documentNumber')?.toString().trim() || null;
		const categoryId = formData.get('categoryId')?.toString().trim() || null;
		const version = formData.get('version')?.toString().trim() || 'v1.0';
		const status = (formData.get('status')?.toString() as 'draft' | 'under_review' | 'effective' | 'archived') || 'draft';
		const accessLevel = (formData.get('accessLevel')?.toString() as 'public' | 'internal' | 'restricted') || 'internal';
		const content = formData.get('content')?.toString() || '';
		const authorDepartment = formData.get('authorDepartment')?.toString().trim() || 'UPTSI UNU Purwokerto';
		const authorRole = formData.get('authorRole')?.toString().trim() || 'Kepala UPTSI';
		const authorName = formData.get('authorName')?.toString().trim() || 'Dr. Ari Tri Wibowo, S.H., M.H., M.Kn.';
		const authorNpp = formData.get('authorNpp')?.toString().trim() || '19890721 201707 1 035';
		const approvedBy = formData.get('approvedBy')?.toString().trim() || null;
		const approverRole = formData.get('approverRole')?.toString().trim() || 'Wakil Rektor II';
		const approverNip = formData.get('approverNip')?.toString().trim() || null;
		const effectiveDate = formData.get('effectiveDate')?.toString() || undefined;
		const reviewCycleMonths = parseInt(formData.get('reviewCycleMonths')?.toString() || '12', 10);
		const changelog = formData.get('changelog')?.toString().trim() || undefined;
		const tagsRaw = formData.get('tags')?.toString().trim();
		const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [];

		if (!title) {
			return fail(400, { error: 'Judul dokumen wajib diisi.' });
		}

		try {
			await documentService.updateDocument(
				tenantId,
				docId,
				{
					title,
					coverSubtitle: coverSubtitle || undefined,
					documentNumber: documentNumber || undefined,
					categoryId: categoryId || undefined,
					version,
					status,
					accessLevel,
					content,
					authorDepartment,
					authorRole,
					authorName,
					authorNpp,
					approvedBy: approvedBy || undefined,
					approverRole,
					approverNip: approverNip || undefined,
					effectiveDate,
					reviewCycleMonths,
					changelog,
					tags
				},
				user.id,
				event
			);

			return { success: true };
		} catch (err: any) {
			return fail(500, { error: err.message || 'Gagal memperbarui dokumen.' });
		}
	}
};
