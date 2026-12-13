import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { libraryService } from '$lib/server/services/library.service';
import { moduleService } from '$lib/server/services/module.service';

export const GET: RequestHandler = async (event) => {
	const { locals, url } = event;
	if (!locals.user || locals.user.role !== 'admin') {
		throw error(401, 'Unauthorized');
	}

	const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';
	if (!(await moduleService.isModuleActive('library', tenantId))) {
		throw error(403, 'Modul Perpustakaan Digital sedang dinonaktifkan oleh Administrator Sistem.');
	}

	const type = url.searchParams.get('type') === 'loans' ? 'loans' : 'books';
	const csvContent =
		type === 'loans'
			? await libraryService.exportLoansCsv(tenantId, locals.user.id, event)
			: await libraryService.exportBooksCsv(tenantId, locals.user.id, event);

	const dateStr = new Date().toISOString().slice(0, 10);

	return new Response(csvContent, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="library-${type}-${dateStr}.csv"`
		}
	});
};
