import type { PageServerLoad, Actions } from './$types';
import { error, fail } from '@sveltejs/kit';
import { graduationService } from '$lib/server/services/graduation.service';
import { moduleService } from '$lib/server/services/module.service';

export const load: PageServerLoad = async ({ locals }) => {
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

	const portal = await graduationService.getPublicPortalInfo(tenantId);

	return {
		portal
	};
};

export const actions: Actions = {
	lookup: async ({ request, locals, url }) => {
		const tenantId = locals.tenant?.id || 'tenant-default';

		if (
			!(await moduleService.isModuleInstalled('graduation')) ||
			!(await moduleService.isModuleActive('graduation', tenantId))
		) {
			return fail(403, { error: 'Modul Kelulusan Digital sedang tidak aktif.' });
		}

		const fd = await request.formData();
		const nisn = fd.get('nisn')?.toString()?.trim() || '';
		const birthDate = fd.get('birthDate')?.toString()?.trim() || '';

		if (!nisn || !birthDate) {
			return fail(400, {
				error: 'NISN dan tanggal lahir wajib diisi.',
				nisn,
				birthDate
			});
		}

		const result = await graduationService.lookupStudentResult(
			tenantId,
			nisn,
			birthDate,
			url.origin
		);

		if (result.error) {
			return fail(400, {
				error: result.error,
				nisn,
				birthDate
			});
		}

		return {
			searched: true,
			nisn,
			birthDate,
			found: result.found,
			student: result.student || null,
			period: result.period || null,
			verifyUrl: result.verifyUrl || '',
			qrDataUrl: result.qrDataUrl || ''
		};
	}
};
