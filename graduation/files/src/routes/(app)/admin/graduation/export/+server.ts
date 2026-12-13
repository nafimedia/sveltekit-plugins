import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { graduationService, type GraduationStatus } from '$lib/server/services/graduation.service';
import { moduleService } from '$lib/server/services/module.service';

export const GET: RequestHandler = async (event) => {
	const { locals, url } = event;
	if (!locals.user || locals.user.role !== 'admin') {
		throw error(401, 'Unauthorized');
	}

	const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';
	if (!(await moduleService.isModuleActive('graduation', tenantId))) {
		throw error(403, 'Modul Kelulusan Digital sedang dinonaktifkan oleh Administrator Sistem.');
	}

	const periodId = url.searchParams.get('periodId') || 'all';
	const status = (url.searchParams.get('status') || 'all') as GraduationStatus | 'all';
	const className = url.searchParams.get('className') || 'all';
	const search = url.searchParams.get('search') || '';

	const csvContent = await graduationService.exportStudentsCsv(
		tenantId,
		{ periodId, status, className, search },
		locals.user.id,
		event
	);
	const dateStr = new Date().toISOString().slice(0, 10);

	return new Response(csvContent, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="graduation-students-${dateStr}.csv"`
		}
	});
};
