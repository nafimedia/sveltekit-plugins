import { redirect, error } from '@sveltejs/kit';
import { analyticsService, type AnalyticsRange } from '$lib/server/services/analytics.service';
import { moduleService } from '$lib/server/services/module.service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	const tenantId = locals.tenant?.id || 'tenant-default';

	const isEn = locals.locale === 'en';
	if (!(await moduleService.isModuleInstalled('analytics'))) {
		throw error(
			403,
			isEn
				? 'Web Analytics plugin is not installed on this system. Please install it from Plugin Settings.'
				: 'Plugin Analitik Web belum dipasang di sistem ini. Harap pasang terlebih dahulu melalui menu Pengaturan Plugin.'
		);
	}

	if (!(await moduleService.isModuleActive('analytics', tenantId))) {
		throw error(
			403,
			isEn
				? 'Web Analytics module is currently disabled by System Administrator.'
				: 'Modul Analitik Web sedang dinonaktifkan oleh Administrator Sistem.'
		);
	}

	const rawRange = url.searchParams.get('range');
	const validRanges: AnalyticsRange[] = ['today', '7d', '30d', 'this_month'];
	const range: AnalyticsRange = validRanges.includes(rawRange as AnalyticsRange)
		? (rawRange as AnalyticsRange)
		: '7d';

	const analyticsData = await analyticsService.getAnalyticsDashboard(
		tenantId,
		range,
		locals.locale || 'id'
	);

	return {
		analytics: analyticsData,
		currentRange: range
	};
};
