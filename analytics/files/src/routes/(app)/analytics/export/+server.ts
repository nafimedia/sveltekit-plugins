import { error, redirect, type RequestHandler } from '@sveltejs/kit';
import { analyticsService, type AnalyticsRange } from '$lib/server/services/analytics.service';
import { moduleService } from '$lib/server/services/module.service';
import { canAccessTenant } from '$lib/server/utils/security';

export const GET: RequestHandler = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login');
	}

	const tenantId = locals.tenant?.id || locals.user.tenantId || 'tenant-default';
	if (!canAccessTenant(locals.user, tenantId)) {
		throw error(403, 'Cross-tenant access denied');
	}

	if (!(await moduleService.isModuleInstalled('analytics'))) {
		throw error(403, 'Plugin Analitik Web belum dipasang di sistem.');
	}

	if (!(await moduleService.isModuleActive('analytics', tenantId))) {
		throw error(403, 'Modul Analitik Web sedang dinonaktifkan.');
	}

	const rawRange = url.searchParams.get('range');
	const validRanges: AnalyticsRange[] = ['today', '7d', '30d', 'this_month'];
	const range: AnalyticsRange = validRanges.includes(rawRange as AnalyticsRange)
		? (rawRange as AnalyticsRange)
		: '30d';

	const csv = await analyticsService.exportAnalyticsCsv(tenantId, range, locals.locale || 'id');

	const dateStr = new Date().toISOString().slice(0, 10);
	const filename = `analytics-${range}-${dateStr}.csv`;

	return new Response(csv, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="${filename}"`,
			'Cache-Control': 'no-cache, no-store, must-revalidate'
		}
	});
};
