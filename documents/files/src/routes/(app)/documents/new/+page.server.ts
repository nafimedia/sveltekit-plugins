import { documentService } from '$lib/server/services/document.service';
import { requirePermission } from '$lib/server/services/rbac.service';
import { fail, redirect, type Actions } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { locals, url } = event;
	const user = locals.user;
	if (!user) throw redirect(303, '/login');

	const hasPermission = await requirePermission(user.id, 'documents.create');
	if (!hasPermission && user.role !== 'admin') {
		throw redirect(303, '/documents');
	}

	const tenant = locals.tenant;
	const tenantId = tenant?.id || 'tenant-default';

	const templateKey = url.searchParams.get('template') || '';

	const categories = await documentService.getCategories(tenantId);

	return {
		categories,
		templateKey,
		defaultAuthorDepartment: 'UPTSI UNU Purwokerto',
		defaultAuthorRole: 'Kepala UPTSI',
		defaultAuthorName: 'Dr. Ari Tri Wibowo, S.H., M.H., M.Kn.',
		defaultAuthorNpp: '19890721 201707 1 035',
		defaultApprovedBy: 'Dr.Ir. Achmad Iqbal, M.Si',
		defaultApproverRole: 'Rektor Universitas Nahdlatul Ulama Purwokerto',
		defaultApproverNip: '19580331 202203 1 239'
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { locals, request } = event;
		const user = locals.user;
		if (!user) return fail(401, { error: 'Tidak diizinkan.' });

		const hasPermission = await requirePermission(user.id, 'documents.create');
		if (!hasPermission && user.role !== 'admin') {
			return fail(403, { error: 'Anda tidak memiliki hak akses untuk membuat dokumen.' });
		}

		const tenant = locals.tenant;
		const tenantId = tenant?.id || 'tenant-default';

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
		const tagsRaw = formData.get('tags')?.toString().trim();
		const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [];

		if (!title) {
			return fail(400, { error: 'Judul dokumen regulasi wajib diisi.' });
		}

		let newId: string;
		try {
			newId = await documentService.createDocument(
				tenantId,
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
					changelog: 'Penerbitan draf dokumen pertama melalui Document Editor.',
					tags
				},
				user.id,
				event
			);
		} catch (err: any) {
			return fail(500, { error: err.message || 'Gagal menyimpan dokumen.' });
		}

		throw redirect(303, `/documents/${newId}/edit?created=1`);
	}
};
