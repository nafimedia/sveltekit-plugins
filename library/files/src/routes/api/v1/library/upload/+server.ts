import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { libraryService } from '$lib/server/services/library.service';
import { moduleService } from '$lib/server/services/module.service';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user || locals.user.role !== 'admin') {
		return json({ success: false, error: 'Akses ditolak.' }, { status: 403 });
	}

	const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

	if (!(await moduleService.isModuleInstalled('library'))) {
		return json(
			{ success: false, error: 'Modul Perpustakaan Digital belum dipasang.' },
			{ status: 403 }
		);
	}

	if (!(await moduleService.isModuleActive('library', tenantId))) {
		return json(
			{ success: false, error: 'Modul Perpustakaan Digital sedang dinonaktifkan.' },
			{ status: 403 }
		);
	}

	try {
		const fd = await request.formData();
		const kind = fd.get('kind')?.toString() === 'ebook' ? 'ebook' : 'cover';
		const file = fd.get('file');

		if (!(file instanceof File)) {
			return json({ success: false, error: 'Berkas tidak ditemukan.' }, { status: 400 });
		}

		const result = await libraryService.uploadLibraryAsset(tenantId, kind, file);
		if (!result.success) {
			return json({ success: false, error: result.error }, { status: 400 });
		}

		return json({ success: true, url: result.url, fileName: result.fileName });
	} catch (err) {
		console.error('Library asset upload error:', err);
		return json({ success: false, error: 'Gagal mengunggah berkas pustaka.' }, { status: 500 });
	}
};
