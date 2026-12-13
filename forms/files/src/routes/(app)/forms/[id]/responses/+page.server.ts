import { redirect, fail, error } from '@sveltejs/kit';
import { formService } from '$lib/server/services/form.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	const tenantId = tenantService.getEffectiveTenantId(locals);

	const isEn = locals.locale === 'en';
	if (!(await moduleService.isModuleInstalled('forms'))) {
		throw error(
			403,
			isEn
				? 'Form Builder plugin is not installed on this system. Please install it from Plugin Settings.'
				: 'Plugin Form Builder & Survei belum dipasang di sistem ini. Harap pasang terlebih dahulu melalui menu Pengaturan Plugin.'
		);
	}

	if (!(await moduleService.isModuleActive('forms', tenantId))) {
		throw error(
			403,
			isEn
				? 'Form Builder module is currently disabled by System Administrator.'
				: 'Modul Form Builder & Survei sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}

	const form = await formService.getFormById(tenantId, params.id);
	if (!form) {
		throw error(404, 'Formulir tidak ditemukan.');
	}

	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

	const [analytics, submissionsData] = await Promise.all([
		formService.getAnalyticsSummary(tenantId, params.id),
		formService.getSubmissions(tenantId, params.id, { page, limit: 20 })
	]);

	return {
		form,
		analytics,
		submissionsData,
		currentPage: page
	};
};

export const actions: Actions = {
	deleteSubmission: async (event) => {
		const { request, locals } = event;
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('forms', tenantId))) {
			return fail(403, { error: 'Modul form builder sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const submissionId = formData.get('submissionId')?.toString();

		if (!submissionId) {
			return fail(400, { error: 'ID tanggapan wajib disertakan.' });
		}

		try {
			await formService.deleteSubmission(tenantId, submissionId, event);
			return { success: true };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal menghapus tanggapan.' });
		}
	}
};
