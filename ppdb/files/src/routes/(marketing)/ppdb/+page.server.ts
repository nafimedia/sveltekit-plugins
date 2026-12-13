import type { PageServerLoad, Actions } from './$types';
import { error, fail } from '@sveltejs/kit';
import { ppdbService, type UploadedPpdbDocInput } from '$lib/server/services/ppdb.service';
import { moduleService } from '$lib/server/services/module.service';

export const load: PageServerLoad = async ({ locals }) => {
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

	const portal = await ppdbService.getPublicPortalData(tenantId);

	return {
		waves: portal.waves
	};
};

export const actions: Actions = {
	register: async (event) => {
		const { request, locals } = event;
		const tenantId = locals.tenant?.id || 'tenant-default';

		if (
			!(await moduleService.isModuleInstalled('ppdb')) ||
			!(await moduleService.isModuleActive('ppdb', tenantId))
		) {
			return fail(403, { error: 'Modul PPDB sedang tidak aktif.' });
		}

		const formData = await request.formData();
		const waveId = formData.get('waveId')?.toString() || '';
		const track = formData.get('track')?.toString() || '';
		const program = formData.get('program')?.toString() || '';
		const fullName = formData.get('fullName')?.toString() || '';
		const nisn = formData.get('nisn')?.toString() || '';
		const nik = formData.get('nik')?.toString() || '';
		const genderRaw = formData.get('gender')?.toString() || 'L';
		const gender = genderRaw === 'P' ? 'P' : 'L';
		const birthPlace = formData.get('birthPlace')?.toString() || '';
		const birthDate = formData.get('birthDate')?.toString() || '';
		const originSchool = formData.get('originSchool')?.toString() || '';
		const avgRaw = formData.get('averageScore')?.toString()?.trim() || '';
		const averageScore = avgRaw ? Number(avgRaw.replace(',', '.')) : null;
		const parentName = formData.get('parentName')?.toString() || '';
		const parentPhone = formData.get('parentPhone')?.toString() || '';
		const email = formData.get('email')?.toString() || '';
		const address = formData.get('address')?.toString() || '';
		const docsRaw = formData.get('documentsJson')?.toString() || '[]';

		let documents: UploadedPpdbDocInput[] = [];
		try {
			const parsed = JSON.parse(docsRaw);
			if (Array.isArray(parsed)) {
				documents = parsed;
			}
		} catch {
			documents = [];
		}

		const result = await ppdbService.submitRegistration(
			tenantId,
			{
				waveId,
				track,
				program,
				fullName,
				nisn,
				nik,
				gender,
				birthPlace,
				birthDate,
				originSchool,
				averageScore: averageScore !== null && !Number.isNaN(averageScore) ? averageScore : null,
				parentName,
				parentPhone,
				email,
				address,
				documents
			},
			event
		);

		if (!result.success) {
			return fail(400, { error: result.error || 'Pendaftaran gagal diproses.' });
		}

		return {
			success: true,
			receipt: result.receipt
		};
	}
};
