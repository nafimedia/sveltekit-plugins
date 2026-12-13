import { json, type RequestHandler } from '@sveltejs/kit';
import { contactService } from '$lib/server/services/contact.service';
import { moduleService } from '$lib/server/services/module.service';

export const POST: RequestHandler = async (event) => {
	try {
		let data: any = {};
		const contentType = event.request.headers.get('content-type') || '';

		if (contentType.includes('application/json')) {
			data = await event.request.json();
		} else if (contentType.includes('multipart/form-data') || contentType.includes('application/x-www-form-urlencoded')) {
			const fd = await event.request.formData();
			data = {
				name: fd.get('name')?.toString(),
				email: fd.get('email')?.toString(),
				phone: fd.get('phone')?.toString(),
				company: fd.get('company')?.toString(),
				subject: fd.get('subject')?.toString(),
				message: fd.get('message')?.toString(),
				hp_check: fd.get('hp_check')?.toString()
			};
		}

		// Anti-bot honeypot check: if hp_check is filled, bot detected
		if (data.hp_check) {
			return json({ success: true, message: 'Pesan Anda berhasil diterima.' });
		}

		const tenantId = event.locals.tenant?.id || 'tenant-default';

		if (!(await moduleService.isModuleInstalled('inbox')) || !(await moduleService.isModuleActive('inbox', tenantId))) {
			return json({ success: false, error: 'Modul pesan kontak sedang dinonaktifkan atau belum dipasang.' }, { status: 403 });
		}

		const ipAddress = event.getClientAddress ? event.getClientAddress() : undefined;
		const userAgent = event.request.headers.get('user-agent') || undefined;

		const inquiry = await contactService.createInquiry(
			tenantId,
			{
				name: data.name,
				email: data.email,
				phone: data.phone,
				company: data.company,
				subject: data.subject,
				message: data.message,
				ipAddress,
				userAgent
			},
			event
		);

		return json({
			success: true,
			message: 'Terima kasih! Pesan Anda telah berhasil dikirimkan kepada tim kami.',
			id: inquiry.id
		});
	} catch (err: any) {
		console.error('Contact submission error:', err);
		return json(
			{
				success: false,
				error: err.message || 'Gagal mengirimkan pesan kontak.'
			},
			{ status: 400 }
		);
	}
};
