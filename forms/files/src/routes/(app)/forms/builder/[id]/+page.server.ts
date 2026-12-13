import { redirect, fail, error } from '@sveltejs/kit';
import { formService } from '$lib/server/services/form.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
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

	return {
		form
	};
};

export const actions: Actions = {
	save: async (event) => {
		const { request, locals, params } = event;
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('forms', tenantId))) {
			return fail(403, { error: 'Modul form builder sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const title = formData.get('title')?.toString();
		const description = formData.get('description')?.toString();
		const slug = formData.get('slug')?.toString();
		const status = formData.get('status')?.toString() as 'draft' | 'published' | 'closed';
		const fieldsJson = formData.get('fields')?.toString();
		const settingsJson = formData.get('settings')?.toString();

		if (!title?.trim()) {
			return fail(400, { error: 'Judul formulir wajib diisi.' });
		}

		let fields = undefined;
		if (fieldsJson) {
			try {
				fields = JSON.parse(fieldsJson);
			} catch {
				return fail(400, { error: 'Format data pertanyaan (fields) tidak valid.' });
			}
		}

		let settings = undefined;
		if (settingsJson) {
			try {
				settings = JSON.parse(settingsJson);
			} catch {
				return fail(400, { error: 'Format pengaturan tidak valid.' });
			}
		}

		try {
			const updated = await formService.updateForm(
				tenantId,
				params.id,
				{
					title,
					description,
					slug,
					status,
					fields,
					settings
				},
				event
			);

			return {
				success: true,
				message: 'Formulir berhasil disimpan.',
				form: updated
			};
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal menyimpan formulir.' });
		}
	}
};
