import type { RequestHandler } from './$types';
import { formService } from '$lib/server/services/form.service';
import { moduleService } from '$lib/server/services/module.service';
import { error } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) {
		throw error(401, 'Unauthorized');
	}

	const tenantId = locals.tenant?.id || 'tenant-default';

	const isEn = locals.locale === 'en';
	if (!(await moduleService.isModuleInstalled('forms'))) {
		throw error(
			403,
			isEn
				? 'Form Builder plugin is not installed on this system.'
				: 'Plugin Form Builder belum dipasang di sistem ini.'
		);
	}

	if (!(await moduleService.isModuleActive('forms', tenantId))) {
		throw error(
			403,
			isEn
				? 'Form Builder module is currently disabled.'
				: 'Modul form builder sedang dinonaktifkan.'
		);
	}

	const { filename, content } = await formService.exportSubmissionsCsv(tenantId, params.id);

	return new Response(content, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="${filename}"`
		}
	});
};
