import { json, type RequestHandler } from '@sveltejs/kit';
import { newsletterService } from '$lib/server/services/newsletter.service';
import { moduleService } from '$lib/server/services/module.service';

export const POST: RequestHandler = async (event) => {
	try {
		let email = '';
		let name: string | undefined;
		let source = 'website_widget';

		const contentType = event.request.headers.get('content-type') || '';

		if (contentType.includes('application/json')) {
			const data = await event.request.json();
			email = data.email || '';
			name = data.name;
			source = data.source || 'website_widget';
		} else if (contentType.includes('multipart/form-data') || contentType.includes('application/x-www-form-urlencoded')) {
			const fd = await event.request.formData();
			email = fd.get('email')?.toString() || '';
			name = fd.get('name')?.toString();
			source = fd.get('source')?.toString() || 'website_widget';
		}

		if (!email.trim()) {
			return json({ success: false, error: 'Alamat email wajib diisi.' }, { status: 400 });
		}

		const tenantId = event.locals.tenant?.id || 'tenant-default';

		if (!(await moduleService.isModuleInstalled('newsletter')) || !(await moduleService.isModuleActive('newsletter', tenantId))) {
			return json({ success: false, error: 'Modul buletin sedang dinonaktifkan atau belum dipasang.' }, { status: 403 });
		}

		const ipAddress = event.getClientAddress ? event.getClientAddress() : undefined;

		const result = await newsletterService.subscribe(
			tenantId,
			email,
			name,
			source,
			ipAddress,
			event
		);

		return json(result);
	} catch (err: any) {
		console.error('Newsletter subscribe error:', err);
		return json(
			{
				success: false,
				error: err.message || 'Gagal mendaftarkan email ke buletin.'
			},
			{ status: 400 }
		);
	}
};
