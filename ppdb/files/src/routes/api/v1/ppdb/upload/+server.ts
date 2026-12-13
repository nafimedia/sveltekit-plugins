import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { ppdbService } from '$lib/server/services/ppdb.service';
import { moduleService } from '$lib/server/services/module.service';

export const POST: RequestHandler = async ({ request, locals }) => {
	const tenantId = locals.tenant?.id || 'tenant-default';

	if (!(await moduleService.isModuleInstalled('ppdb'))) {
		return json(
			{ success: false, error: 'Modul PPDB / SPMB Online belum dipasang di sistem ini.' },
			{ status: 403 }
		);
	}

	if (!(await moduleService.isModuleActive('ppdb', tenantId))) {
		return json(
			{ success: false, error: 'Modul PPDB / SPMB Online sedang dinonaktifkan.' },
			{ status: 403 }
		);
	}

	try {
		const formData = await request.formData();
		const docType = formData.get('docType')?.toString() || '';
		const file = formData.get('file');

		if (!(file instanceof File)) {
			return json({ success: false, error: 'Berkas tidak ditemukan.' }, { status: 400 });
		}

		const result = await ppdbService.uploadApplicantDocument(tenantId, docType, file);
		if (!result.success) {
			return json({ success: false, error: result.error }, { status: 400 });
		}

		return json({ success: true, file: result.file });
	} catch (err) {
		console.error('PPDB document upload error:', err);
		return json(
			{ success: false, error: 'Gagal mengunggah berkas pendaftaran.' },
			{ status: 500 }
		);
	}
};
