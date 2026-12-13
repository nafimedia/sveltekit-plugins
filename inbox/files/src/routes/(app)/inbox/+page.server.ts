import { redirect, fail, error } from '@sveltejs/kit';
import { contactService } from '$lib/server/services/contact.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	const tenantId = tenantService.getEffectiveTenantId(locals);

	const isEn = locals.locale === 'en';
	if (!(await moduleService.isModuleInstalled('inbox'))) {
		throw error(
			403,
			isEn
				? 'Inbox plugin is not installed on this system. Please install it from Plugin Settings.'
				: 'Plugin Kotak Pesan Masuk belum dipasang di sistem ini. Harap pasang terlebih dahulu melalui menu Pengaturan Plugin.'
		);
	}

	if (!(await moduleService.isModuleActive('inbox', tenantId))) {
		throw error(
			403,
			isEn
				? 'Inbox & Contact Inquiries module is currently disabled by System Administrator.'
				: 'Modul Kotak Pesan Masuk sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const status = url.searchParams.get('status') || 'all';
	const search = url.searchParams.get('search') || '';

	const inquiriesData = await contactService.getInquiries(tenantId, {
		page,
		limit: 15,
		status,
		search
	});

	return {
		inquiriesData,
		filters: {
			page,
			status,
			search
		}
	};
};

export const actions: Actions = {
	updateStatus: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('inbox', tenantId))) {
			return fail(403, { error: 'Modul pesan masuk sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const id = formData.get('id')?.toString();
		const status = formData.get('status')?.toString() as any;
		const adminNotes = formData.get('adminNotes')?.toString();

		if (!id || !status) {
			return fail(400, { error: 'ID dan status wajib diisi.' });
		}

		try {
			await contactService.updateInquiryStatus(tenantId, id, status, adminNotes);
			return { success: true };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal memperbarui status pesan.' });
		}
	},

	delete: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('inbox', tenantId))) {
			return fail(403, { error: 'Modul pesan masuk sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const id = formData.get('id')?.toString();

		if (!id) {
			return fail(400, { error: 'ID pesan wajib diisi.' });
		}

		try {
			await contactService.deleteInquiry(tenantId, id);
			return { success: true };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal menghapus pesan.' });
		}
	}
};
