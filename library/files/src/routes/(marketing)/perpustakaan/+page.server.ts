import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { libraryService, type LibraryBookType } from '$lib/server/services/library.service';
import { moduleService } from '$lib/server/services/module.service';

export const load: PageServerLoad = async ({ locals, url }) => {
	const tenantId = locals.tenant?.id || 'tenant-default';
	const isEn = locals.locale === 'en';

	if (!(await moduleService.isModuleInstalled('library'))) {
		throw error(
			403,
			isEn
				? 'Digital Library plugin is not installed on this system.'
				: 'Modul Perpustakaan Digital belum dipasang oleh Administrator Sistem.'
		);
	}

	if (!(await moduleService.isModuleActive('library', tenantId))) {
		throw error(
			403,
			isEn
				? 'Digital Library module is currently disabled by System Administrator.'
				: 'Modul Perpustakaan Digital sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}

	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const limit = Math.min(48, Math.max(6, Number(url.searchParams.get('limit')) || 12));
	const category = url.searchParams.get('category') || 'all';
	const bookType = (url.searchParams.get('bookType') || 'all') as LibraryBookType | 'all';
	const search = url.searchParams.get('search') || '';

	const catalog = await libraryService.getPublicCatalog(tenantId, {
		page,
		limit,
		category,
		bookType,
		search
	});

	return {
		...catalog,
		filters: {
			page,
			limit,
			category,
			bookType,
			search
		}
	};
};
