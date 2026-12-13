import { redirect, fail, error } from '@sveltejs/kit';
import { newsletterService } from '$lib/server/services/newsletter.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	const tenantId = tenantService.getEffectiveTenantId(locals);

	const isEn = locals.locale === 'en';
	if (!(await moduleService.isModuleInstalled('newsletter'))) {
		throw error(
			403,
			isEn
				? 'Newsletter plugin is not installed on this system. Please install it from Plugin Settings.'
				: 'Plugin Pelanggan & Buletin belum dipasang di sistem ini. Harap pasang terlebih dahulu melalui menu Pengaturan Plugin.'
		);
	}

	if (!(await moduleService.isModuleActive('newsletter', tenantId))) {
		throw error(
			403,
			isEn
				? 'Newsletter & Broadcast module is currently disabled by System Administrator.'
				: 'Modul Pelanggan & Buletin sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const status = url.searchParams.get('status') || 'all';
	const search = url.searchParams.get('search') || '';
	const tab = url.searchParams.get('tab') || 'subscribers';

	const [subscribersData, broadcasts] = await Promise.all([
		newsletterService.getSubscribers(tenantId, {
			page,
			limit: 25,
			status,
			search
		}),
		newsletterService.getBroadcasts(tenantId, 20)
	]);

	return {
		subscribersData,
		broadcasts,
		activeTab: tab,
		filters: {
			page,
			status,
			search
		}
	};
};

export const actions: Actions = {
	addSubscriber: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('newsletter', tenantId))) {
			return fail(403, { error: 'Modul buletin sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const email = formData.get('email')?.toString();
		const name = formData.get('name')?.toString();

		if (!email || !email.trim()) {
			return fail(400, { error: 'Alamat email wajib diisi.' });
		}

		try {
			const res = await newsletterService.addSubscriberManual(tenantId, email, name);
			return { success: true, message: res.message };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal menambahkan pelanggan buletin.' });
		}
	},

	toggleStatus: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('newsletter', tenantId))) {
			return fail(403, { error: 'Modul buletin sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const id = formData.get('id')?.toString();

		if (!id) return fail(400, { error: 'ID pelanggan wajib diisi.' });

		try {
			await newsletterService.toggleSubscriberStatus(tenantId, id);
			return { success: true };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal mengubah status pelanggan.' });
		}
	},

	deleteSubscriber: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('newsletter', tenantId))) {
			return fail(403, { error: 'Modul buletin sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const id = formData.get('id')?.toString();

		if (!id) return fail(400, { error: 'ID pelanggan wajib diisi.' });

		try {
			await newsletterService.deleteSubscriber(tenantId, id);
			return { success: true };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal menghapus pelanggan.' });
		}
	},

	sendBroadcast: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('newsletter', tenantId))) {
			return fail(403, { error: 'Modul buletin sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const subject = formData.get('subject')?.toString();
		const content = formData.get('content')?.toString();

		if (!subject?.trim() || !content?.trim()) {
			return fail(400, { error: 'Subjek dan isi pesan siaran wajib diisi.' });
		}

		try {
			const result = await newsletterService.createAndSendBroadcast(tenantId, locals.user.id, {
				subject,
				content
			});
			return {
				success: true,
				message: `Siaran berhasil dikirimkan ke ${result.recipientsCount} pelanggan aktif!`
			};
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal mengirimkan siaran buletin.' });
		}
	},

	deleteBroadcast: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { error: 'Unauthorized' });

		const tenantId = tenantService.getEffectiveTenantId(locals);
		if (!(await moduleService.isModuleActive('newsletter', tenantId))) {
			return fail(403, { error: 'Modul buletin sedang dinonaktifkan.' });
		}

		const formData = await request.formData();
		const id = formData.get('id')?.toString();

		if (!id) return fail(400, { error: 'ID siaran wajib diisi.' });

		try {
			await newsletterService.deleteBroadcast(tenantId, id);
			return { success: true };
		} catch (err: any) {
			return fail(400, { error: err.message || 'Gagal menghapus riwayat siaran.' });
		}
	}
};
