import { fail, error, redirect } from '@sveltejs/kit';
import { formService } from '$lib/server/services/form.service';
import { moduleService } from '$lib/server/services/module.service';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const tenantId = locals.tenant?.id || 'tenant-default';

	if (!(await moduleService.isModuleInstalled('forms'))) {
		throw error(404, 'Layanan formulir publik saat ini tidak tersedia.');
	}

	if (!(await moduleService.isModuleActive('forms', tenantId))) {
		throw error(403, 'Modul formulir sedang tidak aktif.');
	}

	const form = await formService.getFormBySlug(tenantId, params.slug);
	if (!form) {
		throw error(404, 'Formulir tidak ditemukan atau tautan sudah tidak berlaku.');
	}

	return {
		form,
		isWorkspaceUser: !!locals.user
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { request, locals, params, getClientAddress } = event;
		const tenantId = locals.tenant?.id || 'tenant-default';

		if (!(await moduleService.isModuleInstalled('forms')) || !(await moduleService.isModuleActive('forms', tenantId))) {
			return fail(403, { error: 'Modul formulir sedang dinonaktifkan.' });
		}

		const form = await formService.getFormBySlug(tenantId, params.slug);
		if (!form) {
			return fail(404, { error: 'Formulir tidak ditemukan.' });
		}

		if (form.status === 'draft' && !locals.user) {
			return fail(403, { error: 'Formulir ini masih dalam tahap draf dan belum dibuka untuk umum.' });
		}

		const formData = await request.formData();

		// Anti-bot honeypot check
		const botTrap = formData.get('hp_security_check')?.toString();
		if (botTrap) {
			return fail(400, { error: 'Spam terdeteksi.' });
		}

		// Parse answers for each field
		const rawAnswers: Record<string, any> = {};

		for (const field of form.parsedFields) {
			if (field.type === 'checkboxes') {
				const values = formData.getAll(field.id);
				rawAnswers[field.id] = values.map((v) => v.toString().trim()).filter(Boolean);
			} else {
				const val = formData.get(field.id);
				rawAnswers[field.id] = val !== null ? val.toString().trim() : '';
			}
		}

		let ipAddress: string | undefined;
		try {
			ipAddress = getClientAddress();
		} catch {
			ipAddress = undefined;
		}

		const userAgent = request.headers.get('user-agent') || undefined;

		try {
			const result = await formService.submitResponse(
				tenantId,
				form.id,
				rawAnswers,
				{
					ipAddress,
					userAgent
				},
				event
			);

			if (result.redirectUrl) {
				throw redirect(303, result.redirectUrl);
			}

			return {
				success: true,
				confirmationMessage: result.confirmationMessage
			};
		} catch (err: any) {
			// If redirect error, rethrow so SvelteKit handles redirect
			if (err?.status && err?.location) {
				throw err;
			}
			return fail(400, { error: err.message || 'Gagal mengirim tanggapan formulir.' });
		}
	}
};
