import { redirect, fail, error } from '@sveltejs/kit';
import { formService } from '$lib/server/services/form.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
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

	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const status = url.searchParams.get('status') || 'all';
	const search = url.searchParams.get('search') || '';

	const formsData = await formService.listForms(tenantId, {
		page,
		limit: 15,
		status,
		search
	});

	return {
		formsData,
		filters: {
			page,
			status,
			search
		}
	};
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('forms', tenantId))) {
			return fail(403, { error: 'Modul form builder sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const title = formData.get('title')?.toString();
		const description = formData.get('description')?.toString();

		if (!title?.trim()) {
			return fail(400, { error: 'Judul formulir wajib diisi.' });
		}

		try {
			const form = await formService.createForm(tenantId, locals.user.id, {
				title,
				description,
				status: 'draft'
			});
			return { success: true, id: form.id };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal membuat formulir baru.' });
		}
	},

	toggleStatus: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('forms', tenantId))) {
			return fail(403, { error: 'Modul form builder sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const id = formData.get('id')?.toString();
		const status = formData.get('status')?.toString() as any;

		if (!id || !status) {
			return fail(400, { error: 'ID dan status formulir wajib diisi.' });
		}

		try {
			await formService.updateForm(tenantId, id, { status });
			return { success: true };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal mengubah status formulir.' });
		}
	},

	delete: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('forms', tenantId))) {
			return fail(403, { error: 'Modul form builder sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const id = formData.get('id')?.toString();

		if (!id) {
			return fail(400, { error: 'ID formulir wajib diisi.' });
		}

		try {
			await formService.deleteForm(tenantId, id);
			return { success: true };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal menghapus formulir.' });
		}
	}
};
