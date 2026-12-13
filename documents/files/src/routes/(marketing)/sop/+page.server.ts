import { error, fail, type Actions } from '@sveltejs/kit';
import { documentService } from '$lib/server/services/document.service';
import { moduleService } from '$lib/server/services/module.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const tenant = locals.tenant;
	const tenantId = tenant?.id || 'tenant-default';
	const isEn = locals.locale === 'en';

	if (!(await moduleService.isModuleInstalled('documents'))) {
		throw error(
			404,
			isEn
				? 'Document & SOP portal is currently not installed.'
				: 'Portal Dokumen & SOP saat ini belum dipasang.'
		);
	}

	if (!(await moduleService.isModuleActive('documents', tenantId))) {
		throw error(
			403,
			isEn
				? 'Document portal is currently disabled by System Administrator.'
				: 'Portal Dokumen & SOP sedang dinonaktifkan sementara oleh Administrator Sistem.'
		);
	}

	const search = url.searchParams.get('search') || '';
	const categoryId = url.searchParams.get('categoryId') || 'all';
	const year = url.searchParams.get('year') || 'all';
	const page = parseInt(url.searchParams.get('page') || '1', 10);

	const [categories, archiveYears, docsData, summary] = await Promise.all([
		documentService.getCategories(tenantId),
		documentService.getPublicArchiveYears(tenantId),
		documentService.getDocuments(tenantId, {
			search,
			categoryId,
			accessLevel: 'public',
			status: 'effective',
			year,
			page,
			limit: 12
		}),
		documentService.getSummary(tenantId)
	]);

	return {
		categories,
		archiveYears,
		documents: docsData.items,
		pagination: docsData.pagination,
		summary,
		filters: {
			search,
			categoryId,
			year
		}
	};
};

export const actions: Actions = {
	download: async ({ locals, request, getClientAddress }) => {
		const tenantId = locals.tenant?.id || 'tenant-default';
		const formData = await request.formData();
		const docId = formData.get('docId')?.toString().trim();

		if (!docId) return fail(400, { error: 'ID dokumen tidak valid.' });

		const doc = await documentService.getDocumentById(tenantId, docId);
		if (!doc || doc.accessLevel !== 'public' || doc.status !== 'effective') {
			return fail(404, { error: 'Dokumen tidak ditemukan atau akses terbatas.' });
		}

		let ip: string;
		try {
			ip = getClientAddress();
		} catch {
			ip = '127.0.0.1';
		}
		const userAgent = request.headers.get('user-agent') || '';

		await documentService.recordDownload(tenantId, docId, ip, userAgent, locals.user?.id);

		return {
			success: true,
			fileUrl: doc.fileUrl,
			fileName: `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${doc.version}.pdf`
		};
	}
};
