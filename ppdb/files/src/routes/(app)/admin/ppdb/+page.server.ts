import type { PageServerLoad, Actions } from './$types';
import { error, fail, redirect } from '@sveltejs/kit';
import {
	ppdbService,
	type PpdbApplicantStatus,
	type PpdbDocVerificationStatus
} from '$lib/server/services/ppdb.service';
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

	if (!(await moduleService.isModuleInstalled('ppdb'))) {
		throw error(
			403,
			isEn
				? 'PPDB / Student Admission plugin is not installed on this system.'
				: 'Plugin PPDB / SPMB Online belum dipasang di sistem ini. Harap pasang terlebih dahulu melalui Plugin Manager.'
		);
	}

	if (!(await moduleService.isModuleActive('ppdb', tenantId))) {
		throw error(
			403,
			isEn
				? 'PPDB / Student Admission module is currently disabled by System Administrator.'
				: 'Modul PPDB / SPMB Online sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}

	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const limit = Math.min(100, Math.max(5, Number(url.searchParams.get('limit')) || 20));
	const waveId = url.searchParams.get('waveId') || 'all';
	const status = (url.searchParams.get('status') || 'all') as PpdbApplicantStatus | 'all';
	const track = url.searchParams.get('track') || 'all';
	const search = url.searchParams.get('search') || '';

	const overview = await ppdbService.getAdminOverview(tenantId, {
		page,
		limit,
		waveId,
		status,
		track,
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
			ppdbSubdomains: Object.entries(domainLandingPaths)
				.filter(([, target]) => target === '/ppdb')
				.map(([domain]) => domain)
		},
		filters: {
			page,
			limit,
			waveId,
			status,
			track,
			search
		}
	};
};

export const actions: Actions = {
	createWave: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const name = fd.get('name')?.toString()?.trim() || '';
		const academicYear = fd.get('academicYear')?.toString()?.trim() || '';
		const tracksRaw = fd.get('tracks')?.toString() || '';
		const programsRaw = fd.get('programs')?.toString() || '';
		const quota = Number(fd.get('quota')?.toString() || '100');
		const startDate = fd.get('startDate')?.toString() || '';
		const endDate = fd.get('endDate')?.toString() || '';
		const isActive = fd.get('isActive') === 'on' || fd.get('isActive') === 'true';
		const announcementOpen =
			fd.get('announcementOpen') === 'on' || fd.get('announcementOpen') === 'true';
		const notes = fd.get('notes')?.toString() || '';

		if (!name || !academicYear || !startDate || !endDate) {
			return fail(400, { error: 'Nama gelombang, tahun ajaran, dan jadwal wajib diisi.' });
		}

		const tracks = tracksRaw
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean);
		const programs = programsRaw
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean);

		await ppdbService.createWave(
			tenantId,
			{
				name,
				academicYear,
				tracks,
				programs,
				quota,
				startDate,
				endDate,
				isActive,
				announcementOpen,
				notes
			},
			locals.user.id,
			event
		);

		return { success: true };
	},

	updateWave: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const waveId = fd.get('waveId')?.toString() || '';
		const name = fd.get('name')?.toString()?.trim() || '';
		const academicYear = fd.get('academicYear')?.toString()?.trim() || '';
		const tracksRaw = fd.get('tracks')?.toString() || '';
		const programsRaw = fd.get('programs')?.toString() || '';
		const quota = Number(fd.get('quota')?.toString() || '100');
		const startDate = fd.get('startDate')?.toString() || '';
		const endDate = fd.get('endDate')?.toString() || '';
		const isActive = fd.get('isActive') === 'on' || fd.get('isActive') === 'true';
		const announcementOpen =
			fd.get('announcementOpen') === 'on' || fd.get('announcementOpen') === 'true';
		const notes = fd.get('notes')?.toString() || '';

		if (!waveId || !name || !academicYear || !startDate || !endDate) {
			return fail(400, { error: 'Data gelombang tidak lengkap.' });
		}

		const updated = await ppdbService.updateWave(
			tenantId,
			waveId,
			{
				name,
				academicYear,
				tracks: tracksRaw
					.split(',')
					.map((s) => s.trim())
					.filter(Boolean),
				programs: programsRaw
					.split(',')
					.map((s) => s.trim())
					.filter(Boolean),
				quota,
				startDate,
				endDate,
				isActive,
				announcementOpen,
				notes
			},
			locals.user.id,
			event
		);

		if (!updated) return fail(404, { error: 'Gelombang tidak ditemukan.' });
		return { success: true };
	},

	toggleWave: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const waveId = fd.get('waveId')?.toString() || '';
		const field = fd.get('field')?.toString();

		if (!waveId || (field !== 'isActive' && field !== 'announcementOpen')) {
			return fail(400, { error: 'Parameter toggle tidak valid.' });
		}

		const updated = await ppdbService.toggleWaveField(
			tenantId,
			waveId,
			field,
			locals.user.id,
			event
		);
		if (!updated) return fail(404, { error: 'Gelombang tidak ditemukan.' });
		return { success: true };
	},

	deleteWave: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const waveId = fd.get('waveId')?.toString() || '';
		if (!waveId) return fail(400, { error: 'ID gelombang wajib diisi.' });

		const deleted = await ppdbService.deleteWave(tenantId, waveId, locals.user.id, event);
		if (!deleted) return fail(404, { error: 'Gelombang tidak ditemukan.' });
		return { success: true };
	},

	updateApplicantStatus: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const applicantId = fd.get('applicantId')?.toString() || '';
		const status = fd.get('status')?.toString() as PpdbApplicantStatus;
		const reviewerNotes = fd.get('reviewerNotes')?.toString();

		if (!applicantId || !status) {
			return fail(400, { error: 'Parameter status pendaftar tidak lengkap.' });
		}

		const updated = await ppdbService.updateApplicantStatus(
			tenantId,
			applicantId,
			status,
			reviewerNotes,
			locals.user.id,
			event
		);
		if (!updated) return fail(404, { error: 'Pendaftar tidak ditemukan.' });
		return { success: true };
	},

	verifyDocument: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const documentId = fd.get('documentId')?.toString() || '';
		const verificationStatus = fd.get('verificationStatus')?.toString() as PpdbDocVerificationStatus;
		const notes = fd.get('notes')?.toString();

		if (!documentId || !verificationStatus) {
			return fail(400, { error: 'Parameter verifikasi berkas tidak lengkap.' });
		}

		const updated = await ppdbService.verifyDocument(
			tenantId,
			documentId,
			verificationStatus,
			notes,
			locals.user.id,
			event
		);
		if (!updated) return fail(404, { error: 'Berkas tidak ditemukan.' });
		return { success: true };
	},

	deleteApplicant: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const applicantId = fd.get('applicantId')?.toString() || '';
		if (!applicantId) return fail(400, { error: 'ID pendaftar tidak lengkap.' });

		const deleted = await ppdbService.deleteApplicant(tenantId, applicantId, locals.user.id, event);
		if (!deleted) return fail(404, { error: 'Pendaftar tidak ditemukan.' });
		return { success: true };
	},

	saveTenantLanding: async (event) => {
		const { request, locals } = event;
		if (!locals.user || locals.user.role !== 'admin') {
			return fail(403, { error: 'Unauthorized' });
		}
		const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';

		const fd = await request.formData();
		const usePpdbAsHome = fd.get('usePpdbAsHome')?.toString() === 'true';

		await tenantService.updateBranding(
			tenantId,
			{ settings: { landingPath: usePpdbAsHome ? '/ppdb' : '' } },
			locals.user.id,
			event
		);

		return { success: true };
	},

	addPpdbDomainRoute: async (event) => {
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
			return fail(400, { error: 'Format domain tidak valid (contoh: ppdb.mabirhud.sch.id).' });
		}

		const tenant = await tenantService.getTenantById(tenantId);
		const existingSettings = tenantService.parseTenantSettings(tenant?.settings ?? locals.tenant?.settings);
		const existingMap =
			existingSettings.domainLandingPaths &&
			typeof existingSettings.domainLandingPaths === 'object' &&
			!Array.isArray(existingSettings.domainLandingPaths)
				? (existingSettings.domainLandingPaths as Record<string, string>)
				: {};

		const nextMap: Record<string, string> = {
			...existingMap,
			[cleanDomain]: '/ppdb'
		};

		await tenantService.updateBranding(
			tenantId,
			{ settings: { domainLandingPaths: nextMap } },
			locals.user.id,
			event
		);

		return { success: true };
	},

	removePpdbDomainRoute: async (event) => {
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
		const existingSettings = tenantService.parseTenantSettings(tenant?.settings ?? locals.tenant?.settings);
		const existingMap =
			existingSettings.domainLandingPaths &&
			typeof existingSettings.domainLandingPaths === 'object' &&
			!Array.isArray(existingSettings.domainLandingPaths)
				? ({ ...(existingSettings.domainLandingPaths as Record<string, string>) })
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
