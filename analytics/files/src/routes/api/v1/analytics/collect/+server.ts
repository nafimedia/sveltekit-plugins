import { json, type RequestHandler } from '@sveltejs/kit';
import { analyticsService } from '$lib/server/services/analytics.service';
import { moduleService } from '$lib/server/services/module.service';

export const POST: RequestHandler = async ({ request, locals, getClientAddress, url }) => {
	try {
		const tenantId = locals.tenant?.id || 'tenant-default';

		// Route guarding for dynamic module: ignore beacon if uninstalled or inactive
		if (!(await moduleService.isModuleInstalled('analytics')) || !(await moduleService.isModuleActive('analytics', tenantId))) {
			return new Response(null, { status: 204 });
		}

		const body = await request.json().catch(() => ({}));

		const path = typeof body.path === 'string' ? body.path : '/';
		const title = typeof body.title === 'string' ? body.title : null;
		const referrer = typeof body.referrer === 'string' ? body.referrer : null;

		let ipAddress: string | null = null;
		try {
			ipAddress = getClientAddress();
		} catch {
			ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('cf-connecting-ip') || null;
		}

		const userAgent = request.headers.get('user-agent');
		const host = url.host;
		const country = request.headers.get('cf-ipcountry') || request.headers.get('x-country-code') || null;

		await analyticsService.recordPageView({
			tenantId,
			path,
			title,
			referrer,
			userAgent,
			ipAddress,
			host,
			country
		});

		return json({ success: true });
	} catch (error) {
		return json({ success: false });
	}
};
