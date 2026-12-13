import type { PageServerLoad, Actions } from './$types';
import { error, fail } from '@sveltejs/kit';
import { ppdbService } from '$lib/server/services/ppdb.service';
import { moduleService } from '$lib/server/services/module.service';

export const load: PageServerLoad = async ({ locals, url }) => {
	const tenantId = locals.tenant?.id || 'tenant-default';
	const isEn = locals.locale === 'en';

	if (!(await moduleService.isModuleInstalled('ppdb'))) {
		throw error(
			403,
			isEn
				? 'PPDB / Student Admission plugin is not installed on this system.'
				: 'Modul PPDB / SPMB Online belum dipasang oleh Administrator Sistem.'
		);
	}

	if (!(await moduleService.isModuleActive('ppdb', tenantId))) {
		throw error(
			403,
			isEn
				? 'PPDB / Student Admission module is currently disabled by System Administrator.'
				: 'Modul PPDB / SPMB Online sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}

	const reg = url.searchParams.get('reg')?.trim() || '';
	const nisn = url.searchParams.get('nisn')?.trim() || '';

	let lookupResult = null;
	if (reg && nisn) {
		lookupResult = await ppdbService.checkApplicantStatus(tenantId, reg, nisn);
	}

	return {
		initialReg: reg,
		initialNisn: nisn,
		initialResult: lookupResult
	};
};

export const actions: Actions = {
	lookup: async ({ request, locals }) => {
		const tenantId = locals.tenant?.id || 'tenant-default';

		if (
			!(await moduleService.isModuleInstalled('ppdb')) ||
			!(await moduleService.isModuleActive('ppdb', tenantId))
		) {
			return fail(403, { error: 'Modul PPDB sedang tidak aktif.' });
		}

		const formData = await request.formData();
		const registrationNumber = formData.get('registrationNumber')?.toString()?.trim() || '';
		const nisn = formData.get('nisn')?.toString()?.trim() || '';

		if (!registrationNumber || !nisn) {
			return fail(400, {
				error: 'Nomor Pendaftaran dan NISN wajib diisi.',
				registrationNumber,
				nisn
			});
		}

		const result = await ppdbService.checkApplicantStatus(tenantId, registrationNumber, nisn);
		return {
			searched: true,
			registrationNumber,
			nisn,
			found: result.found,
			applicant: result.applicant || null
		};
	}
};
