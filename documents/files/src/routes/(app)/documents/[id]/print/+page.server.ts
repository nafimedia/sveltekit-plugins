import { documentService } from '$lib/server/services/document.service';
import { requirePermission } from '$lib/server/services/rbac.service';
import { settingsService } from '$lib/server/services/settings.service';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { locals, params } = event;
	const user = locals.user;
	if (!user) throw redirect(303, '/login');

	const hasPermission = await requirePermission(user.id, 'documents.view');
	if (!hasPermission && user.role !== 'admin') {
		throw redirect(303, '/documents');
	}

	const tenant = locals.tenant;
	const tenantId = tenant?.id || 'tenant-default';
	const docId = params.id;
	if (!docId) {
		throw error(404, 'ID dokumen tidak ditemukan.');
	}

	const [document, systemLogoUrl, systemAppName] = await Promise.all([
		documentService.getDocumentById(tenantId, docId),
		settingsService.get('app_logo_url', ''),
		settingsService.get('app_name', 'Universitas Nahdlatul Ulama Purwokerto')
	]);

	if (!document) {
		throw error(404, 'Dokumen tata kelola tidak ditemukan.');
	}

	const effectiveLogoUrl = tenant?.logoUrl || systemLogoUrl || null;
	const effectiveTenant = tenant
		? {
				...tenant,
				logoUrl: effectiveLogoUrl,
				appName: tenant.appName || systemAppName || 'Universitas Nahdlatul Ulama Purwokerto'
		  }
		: {
				id: 'tenant-default',
				name: systemAppName,
				appName: systemAppName,
				logoUrl: effectiveLogoUrl
		  };

	return {
		document,
		tenant: effectiveTenant
	};
};
