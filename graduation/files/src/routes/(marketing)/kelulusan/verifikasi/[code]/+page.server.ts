import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { graduationService } from '$lib/server/services/graduation.service';
import { moduleService } from '$lib/server/services/module.service';

export const load: PageServerLoad = async ({ locals, params }) => {
	const tenantId = locals.tenant?.id || 'tenant-default';
	const isEn = locals.locale === 'en';

	if (!(await moduleService.isModuleInstalled('graduation'))) {
		throw error(
			403,
			isEn
				? 'Digital Graduation SKL plugin is not installed on this system.'
				: 'Modul Kelulusan Online SKL Digital belum dipasang oleh Administrator Sistem.'
		);
	}

	if (!(await moduleService.isModuleActive('graduation', tenantId))) {
		throw error(
			403,
			isEn
				? 'Digital Graduation SKL module is currently disabled by System Administrator.'
				: 'Modul Kelulusan Online SKL Digital sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}

	const verification = await graduationService.verifySklByCode(tenantId, params.code || '');

	return {
		code: params.code,
		verification
	};
};
