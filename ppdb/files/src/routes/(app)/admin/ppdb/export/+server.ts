import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { ppdbService, type PpdbApplicantStatus } from '$lib/server/services/ppdb.service';
import { moduleService } from '$lib/server/services/module.service';

export const GET: RequestHandler = async (event) => {
	const { locals, url } = event;
	if (!locals.user || locals.user.role !== 'admin') {
		throw error(401, 'Unauthorized');
	}

	const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';
	if (!(await moduleService.isModuleActive('ppdb', tenantId))) {
		throw error(403, 'Modul PPDB sedang dinonaktifkan oleh Administrator Sistem.');
	}

	const waveId = url.searchParams.get('waveId') || 'all';
	const status = (url.searchParams.get('status') || 'all') as PpdbApplicantStatus | 'all';
	const track = url.searchParams.get('track') || 'all';
	const search = url.searchParams.get('search') || '';

	const csvContent = await ppdbService.exportApplicantsCsv(
		tenantId,
		{ waveId, status, track, search },
		locals.user.id,
		event
	);
	const dateStr = new Date().toISOString().slice(0, 10);

	return new Response(csvContent, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="ppdb-applicants-${dateStr}.csv"`
		}
	});
};
