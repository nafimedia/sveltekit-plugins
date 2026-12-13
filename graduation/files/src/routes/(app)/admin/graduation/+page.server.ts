import type { PageServerLoad, Actions } from './$types';
import { error, fail, redirect } from '@sveltejs/kit';
import {
	graduationService,
	parseScoresTextarea,
	type GraduationStatus
} from '$lib/server/services/graduation.service';
import { moduleService } from '$lib/server/services/module.service';
import { tenantService } from '$lib/server/services/tenant.service';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	if (locals.user.role !== 'admin') {
		throw error(403, 'Akses Ditolak');
	}

	const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';
	const isEn = locals.locale === 'en';

	if (!(await moduleService.isModuleInstalled('graduation'))) {
		throw error(
			403,
			isEn
				? 'Digital Graduation SKL plugin is not installed on this system.'
				: 'Plugin Kelulusan Online SKL Digital belum dipasang di sistem ini.'
		);
	}

	if (!(await moduleService.isModuleActive('graduation', tenantId))) {
		throw error(
			403,
			isEn
				? 'Digital Graduation SKL module is currently disabled by System Administrator.'
				: 'Modul Kelulusan Online SKL Digital sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}

	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const limit = Math.min(100, Math.max(5, Number(url.searchParams.get('limit')) || 20));
	const periodId = url.searchParams.get('periodId') || 'all';
	const status = (url.searchParams.get('status') || 'all') as GraduationStatus | 'all';
	const className = url.searchParams.get('className') || 'all';
	const search = url.searchParams.get('search') || '';

	const overview = await graduationService.getAdminOverview(tenantId, {
		page,
		limit,
		periodId,
		status,
		className,
		search
	});

	const tenantSettings = tenantService.parseTenantSettings(locals.tenant?.settings);
	const domainLandingPaths =
		tenantSettings.domainLandingPaths &&
		typeof tenantSettings.domainLandingPaths === 'object' &&
		!Array.isArray(tenantSettings.domainLandingPaths)
			? (tenantSettings.domainLandingPaths as Record<string, string>)
			: {};

	return {
		...overview,
		portalConfig: {
			landingPath: typeof tenantSettings.landingPath === 'string' ? tenantSettings.landingPath : '',
			graduationSubdomains: Object.entries(domainLandingPaths)
				.filter(([, target]) => target === '/kelulusan')
				.map(([domain]) => domain)
		},
		filters: {
			page,
			limit,
			periodId,
			status,
			className,
			search
		}
	};
};

export const actions: Actions = {
	createPeriod: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const title = fd.get('title')?.toString()?.trim() || '';
		const academicYear = fd.get('academicYear')?.toString()?.trim() || '';
		const letterNumberPrefix = fd.get('letterNumberPrefix')?.toString() || '';
		const schoolName = fd.get('schoolName')?.toString() || '';
		const schoolAddress = fd.get('schoolAddress')?.toString() || '';
		const principalName = fd.get('principalName')?.toString() || '';
		const principalNip = fd.get('principalNip')?.toString() || '';
		const issueCity = fd.get('issueCity')?.toString() || '';
		const issueDate = fd.get('issueDate')?.toString() || '';
		const releaseAt = fd.get('releaseAt')?.toString() || '';
		const isActive = fd.get('isActive') === 'on' || fd.get('isActive') === 'true';
		const isPublished = fd.get('isPublished') === 'on' || fd.get('isPublished') === 'true';
		const announcementNote = fd.get('announcementNote')?.toString() || '';

		if (!title || !academicYear || !releaseAt) {
			return fail(400, { error: 'Judul periode, tahun ajaran, dan jadwal rilis wajib diisi.' });
		}

		await graduationService.createPeriod(
			tenantId,
			{
				title,
				academicYear,
				letterNumberPrefix,
				schoolName,
				schoolAddress,
				principalName,
				principalNip,
				issueCity,
				issueDate,
				releaseAt,
				isActive,
				isPublished,
				announcementNote
			},
			locals.user.id,
			event
		);

		return { success: true };
	},

	updatePeriod: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const periodId = fd.get('periodId')?.toString() || '';
		const title = fd.get('title')?.toString()?.trim() || '';
		const academicYear = fd.get('academicYear')?.toString()?.trim() || '';
		const letterNumberPrefix = fd.get('letterNumberPrefix')?.toString() || '';
		const schoolName = fd.get('schoolName')?.toString() || '';
		const schoolAddress = fd.get('schoolAddress')?.toString() || '';
		const principalName = fd.get('principalName')?.toString() || '';
		const principalNip = fd.get('principalNip')?.toString() || '';
		const issueCity = fd.get('issueCity')?.toString() || '';
		const issueDate = fd.get('issueDate')?.toString() || '';
		const releaseAt = fd.get('releaseAt')?.toString() || '';
		const isActive = fd.get('isActive') === 'on' || fd.get('isActive') === 'true';
		const isPublished = fd.get('isPublished') === 'on' || fd.get('isPublished') === 'true';
		const announcementNote = fd.get('announcementNote')?.toString() || '';

		if (!periodId || !title || !academicYear || !releaseAt) {
			return fail(400, { error: 'Data periode kelulusan tidak lengkap.' });
		}

		const updated = await graduationService.updatePeriod(
			tenantId,
			periodId,
			{
				title,
				academicYear,
				letterNumberPrefix,
				schoolName,
				schoolAddress,
				principalName,
				principalNip,
				issueCity,
				issueDate,
				releaseAt,
				isActive,
				isPublished,
				announcementNote
			},
			locals.user.id,
			event
		);

		if (!updated) return fail(404, { error: 'Periode tidak ditemukan.' });
		return { success: true };
	},

	togglePeriod: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const periodId = fd.get('periodId')?.toString() || '';
		const field = fd.get('field')?.toString();

		if (!periodId || (field !== 'isActive' && field !== 'isPublished')) {
			return fail(400, { error: 'Parameter toggle tidak valid.' });
		}

		const updated = await graduationService.togglePeriodField(
			tenantId,
			periodId,
			field,
			locals.user.id,
			event
		);
		if (!updated) return fail(404, { error: 'Periode tidak ditemukan.' });
		return { success: true };
	},

	deletePeriod: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const periodId = fd.get('periodId')?.toString() || '';
		if (!periodId) return fail(400, { error: 'ID periode wajib diisi.' });

		const deleted = await graduationService.deletePeriod(tenantId, periodId, locals.user.id, event);
		if (!deleted) return fail(404, { error: 'Periode tidak ditemukan.' });
		return { success: true };
	},

	createStudent: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const periodId = fd.get('periodId')?.toString() || '';
		const nisn = fd.get('nisn')?.toString() || '';
		const nis = fd.get('nis')?.toString() || '';
		const examNumber = fd.get('examNumber')?.toString() || '';
		const fullName = fd.get('fullName')?.toString() || '';
		const birthPlace = fd.get('birthPlace')?.toString() || '';
		const birthDate = fd.get('birthDate')?.toString() || '';
		const className = fd.get('className')?.toString() || '';
		const major = fd.get('major')?.toString() || '';
		const parentName = fd.get('parentName')?.toString() || '';
		const avgRaw = fd.get('averageScore')?.toString()?.trim() || '';
		const averageScore = avgRaw ? Number(avgRaw.replace(',', '.')) : null;
		const scoresRaw = fd.get('scoresText')?.toString() || '';
		const scoresJson = parseScoresTextarea(scoresRaw);
		const status = (fd.get('status')?.toString() || 'pending') as GraduationStatus;
		const sklNumber = fd.get('sklNumber')?.toString() || '';
		const notes = fd.get('notes')?.toString() || '';

		const result = await graduationService.createStudent(
			tenantId,
			{
				periodId,
				nisn,
				nis,
				examNumber,
				fullName,
				birthPlace,
				birthDate,
				className,
				major,
				parentName,
				averageScore: averageScore !== null && !Number.isNaN(averageScore) ? averageScore : null,
				scoresJson,
				status,
				sklNumber,
				notes
			},
			locals.user.id,
			event
		);

		if (!result.success) {
			return fail(400, { error: result.error || 'Gagal menyimpan data siswa.' });
		}
		return { success: true };
	},

	updateStudent: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const studentId = fd.get('studentId')?.toString() || '';
		const nisn = fd.get('nisn')?.toString() || '';
		const nis = fd.get('nis')?.toString() || '';
		const examNumber = fd.get('examNumber')?.toString() || '';
		const fullName = fd.get('fullName')?.toString() || '';
		const birthPlace = fd.get('birthPlace')?.toString() || '';
		const birthDate = fd.get('birthDate')?.toString() || '';
		const className = fd.get('className')?.toString() || '';
		const major = fd.get('major')?.toString() || '';
		const parentName = fd.get('parentName')?.toString() || '';
		const avgRaw = fd.get('averageScore')?.toString()?.trim() || '';
		const averageScore = avgRaw ? Number(avgRaw.replace(',', '.')) : null;
		const scoresRaw = fd.get('scoresText')?.toString() || '';
		const scoresJson = parseScoresTextarea(scoresRaw);
		const status = (fd.get('status')?.toString() || 'pending') as GraduationStatus;
		const sklNumber = fd.get('sklNumber')?.toString() || '';
		const notes = fd.get('notes')?.toString() || '';

		if (!studentId) return fail(400, { error: 'ID siswa wajib diisi.' });

		const result = await graduationService.updateStudent(
			tenantId,
			studentId,
			{
				nisn,
				nis,
				examNumber,
				fullName,
				birthPlace,
				birthDate,
				className,
				major,
				parentName,
				averageScore: averageScore !== null && !Number.isNaN(averageScore) ? averageScore : null,
				scoresJson,
				status,
				sklNumber,
				notes
			},
			locals.user.id,
			event
		);

		if (!result.success) {
			return fail(400, { error: result.error || 'Gagal memperbarui data siswa.' });
		}
		return { success: true };
	},

	deleteStudent: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const studentId = fd.get('studentId')?.toString() || '';
		if (!studentId) return fail(400, { error: 'ID siswa wajib diisi.' });

		const deleted = await graduationService.deleteStudent(tenantId, studentId, locals.user.id, event);
		if (!deleted) return fail(404, { error: 'Data siswa tidak ditemukan.' });
		return { success: true };
	},

	importCsv: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const periodId = fd.get('periodId')?.toString() || '';
		const csvFile = fd.get('csvFile');
		const csvPaste = fd.get('csvText')?.toString() || '';

		let csvContent = csvPaste;
		if (csvFile instanceof File && csvFile.size > 0) {
			csvContent = await csvFile.text();
		}

		if (!periodId || !csvContent.trim()) {
			return fail(400, { error: 'Periode dan berkas CSV wajib disediakan.' });
		}

		const result = await graduationService.bulkImportCsv(
			tenantId,
			periodId,
			csvContent,
			locals.user.id,
			event
		);

		if (!result.success) {
			return fail(400, { error: result.error || 'Gagal mengimpor CSV.' });
		}
		return {
			success: true,
			importResult: {
				imported: result.imported,
				skipped: result.skipped
			}
		};
	},

	saveTenantLanding: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const useGraduationAsHome = fd.get('useGraduationAsHome')?.toString() === 'true';

		await tenantService.updateBranding(
			tenantId,
			{ settings: { landingPath: useGraduationAsHome ? '/kelulusan' : '' } },
			locals.user.id,
			event
		);

		return { success: true };
	},

	addGraduationDomainRoute: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const rawDomain = fd.get('domain')?.toString() || '';
		const cleanDomain = rawDomain
			.trim()
			.toLowerCase()
			.replace(/^https?:\/\//, '')
			.replace(/\/.*$/, '')
			.split(':')[0];

		if (
			!cleanDomain ||
			!cleanDomain.includes('.') ||
			cleanDomain.includes(' ') ||
			cleanDomain.startsWith('.') ||
			cleanDomain.endsWith('.')
		) {
			return fail(400, { error: 'Format domain tidak valid (contoh: kelulusan.mabirhud.sch.id).' });
		}

		const tenant = await tenantService.getTenantById(tenantId);
		const existingSettings = tenantService.parseTenantSettings(
			tenant?.settings ?? locals.tenant?.settings
		);
		const existingMap =
			existingSettings.domainLandingPaths &&
			typeof existingSettings.domainLandingPaths === 'object' &&
			!Array.isArray(existingSettings.domainLandingPaths)
				? (existingSettings.domainLandingPaths as Record<string, string>)
				: {};

		await tenantService.updateBranding(
			tenantId,
			{ settings: { domainLandingPaths: { ...existingMap, [cleanDomain]: '/kelulusan' } } },
			locals.user.id,
			event
		);

		return { success: true };
	},

	removeGraduationDomainRoute: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const cleanDomain = (fd.get('domain')?.toString() || '').trim().toLowerCase();
		if (!cleanDomain) {
			return fail(400, { error: 'Domain wajib diisi.' });
		}

		const tenant = await tenantService.getTenantById(tenantId);
		const existingSettings = tenantService.parseTenantSettings(
			tenant?.settings ?? locals.tenant?.settings
		);
		const existingMap =
			existingSettings.domainLandingPaths &&
			typeof existingSettings.domainLandingPaths === 'object' &&
			!Array.isArray(existingSettings.domainLandingPaths)
				? { ...(existingSettings.domainLandingPaths as Record<string, string>) }
				: {};

		delete existingMap[cleanDomain];

		await tenantService.updateBranding(
			tenantId,
			{ settings: { domainLandingPaths: existingMap } },
			locals.user.id,
			event
		);

		return { success: true };
	}
};
