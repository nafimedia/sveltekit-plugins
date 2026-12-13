import { db, analyticsPageviews, posts, type AnalyticsPageview, type NewAnalyticsPageview } from '$lib/server/db';
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm';
import { cacheGet, cacheSet, cacheDel } from '$lib/server/redis';
import { sanitizeCsvCell } from '$lib/server/utils/security';
import crypto from 'crypto';

export type AnalyticsRange = 'today' | '7d' | '30d' | 'this_month';

export interface TimelineDataPoint {
	key: string;
	label: string;
	views: number;
	visitors: number;
}

export interface TopPageItem {
	path: string;
	title: string | null;
	views: number;
	visitors: number;
	percentage: number;
}

export interface TopReferrerItem {
	domain: string;
	type: string;
	count: number;
	percentage: number;
}

export interface DistributionItem {
	name: string;
	count: number;
	percentage: number;
}

export interface RecentVisitItem {
	path: string;
	title: string | null;
	referrerDomain: string | null;
	browser: string | null;
	os: string | null;
	device: string;
	createdAt: Date;
}

export interface AnalyticsDashboardData {
	range: AnalyticsRange;
	totalViews: number;
	uniqueVisitors: number;
	avgDailyViews: number;
	liveVisitors: number;
	topReferrer: string;
	timeline: TimelineDataPoint[];
	topPages: TopPageItem[];
	topReferrers: TopReferrerItem[];
	devices: DistributionItem[];
	browsers: DistributionItem[];
	operatingSystems: DistributionItem[];
	recentVisits: RecentVisitItem[];
}

export const analyticsService = {
	/**
	 * Parse user-agent into clean device, browser, and OS representations
	 */
	parseUserAgent(ua: string | null | undefined): {
		device: 'desktop' | 'mobile' | 'tablet';
		browser: string;
		os: string;
		isBot: boolean;
	} {
		if (!ua) {
			return { device: 'desktop', browser: 'Unknown', os: 'Unknown', isBot: false };
		}

		// 1. Bot check
		const botRegex = /(bot|crawler|spider|crawling|lighthouse|headlesschrome|googlebot|bingbot|yandex|duckduckbot|slurp|baiduspider|curl|wget|python|php|httpclient)/i;
		if (botRegex.test(ua)) {
			return { device: 'desktop', browser: 'Bot', os: 'Bot', isBot: true };
		}

		// 2. Device
		let device: 'desktop' | 'mobile' | 'tablet' = 'desktop';
		if (/tablet|ipad|playbook|silk/i.test(ua)) {
			device = 'tablet';
		} else if (/mobile|iphone|android.*mobile|blackberry|phone|iemobile/i.test(ua)) {
			device = 'mobile';
		}

		// 3. Browser
		let browser = 'Other';
		if (/edg|edge/i.test(ua)) browser = 'Edge';
		else if (/samsungbrowser/i.test(ua)) browser = 'Samsung Internet';
		else if (/opr|opera/i.test(ua)) browser = 'Opera';
		else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
		else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
		else if (/safari/i.test(ua)) browser = 'Safari';

		// 4. OS
		let os = 'Other';
		if (/windows nt 10.0/i.test(ua)) os = 'Windows 10/11';
		else if (/windows/i.test(ua)) os = 'Windows';
		else if (/android/i.test(ua)) os = 'Android';
		else if (/ipad|iphone|ipod/i.test(ua)) os = 'iOS';
		else if (/mac os x/i.test(ua)) os = 'macOS';
		else if (/linux/i.test(ua)) os = 'Linux';

		return { device, browser, os, isBot: false };
	},

	/**
	 * Classify external referrer into category and clean domain
	 */
	parseReferrer(referrer: string | null | undefined, currentHost?: string): {
		domain: string;
		type: 'direct' | 'search' | 'social' | 'internal' | 'external';
	} {
		if (!referrer || referrer.trim() === '') {
			return { domain: 'direct', type: 'direct' };
		}

		try {
			const url = new URL(referrer);
			const hostname = url.hostname.toLowerCase().replace(/^www\./, '');

			if (currentHost && (hostname === currentHost || hostname.endsWith(`.${currentHost}`))) {
				return { domain: 'internal', type: 'internal' };
			}

			// Search engines
			if (/google\./.test(hostname)) return { domain: 'google.com', type: 'search' };
			if (/bing\./.test(hostname)) return { domain: 'bing.com', type: 'search' };
			if (/yahoo\./.test(hostname)) return { domain: 'yahoo.com', type: 'search' };
			if (/duckduckgo\./.test(hostname)) return { domain: 'duckduckgo.com', type: 'search' };
			if (/ecosia\./.test(hostname)) return { domain: 'ecosia.org', type: 'search' };
			if (/baidu\./.test(hostname)) return { domain: 'baidu.com', type: 'search' };

			// Social media
			if (/instagram\./.test(hostname)) return { domain: 'instagram.com', type: 'social' };
			if (/facebook\.|fb\.com/.test(hostname)) return { domain: 'facebook.com', type: 'social' };
			if (/t\.co|twitter\.|x\.com/.test(hostname)) return { domain: 'x.com', type: 'social' };
			if (/linkedin\./.test(hostname)) return { domain: 'linkedin.com', type: 'social' };
			if (/tiktok\./.test(hostname)) return { domain: 'tiktok.com', type: 'social' };
			if (/youtube\.|youtu\.be/.test(hostname)) return { domain: 'youtube.com', type: 'social' };
			if (/reddit\./.test(hostname)) return { domain: 'reddit.com', type: 'social' };
			if (/whatsapp\.|wa\.me/.test(hostname)) return { domain: 'whatsapp.com', type: 'social' };

			return { domain: hostname, type: 'external' };
		} catch {
			return { domain: 'direct', type: 'direct' };
		}
	},

	/**
	 * Record a pageview in a zero-cookie, privacy-friendly manner
	 */
	async recordPageView(params: {
		tenantId: string;
		path: string;
		title?: string | null;
		referrer?: string | null;
		userAgent?: string | null;
		ipAddress?: string | null;
		host?: string;
		country?: string | null;
	}): Promise<boolean> {
		try {
			const { device, browser, os, isBot } = this.parseUserAgent(params.userAgent);
			if (isBot) {
				return false; // Skip bot hits
			}

			const { domain: referrerDomain, type: referrerType } = this.parseReferrer(
				params.referrer,
				params.host
			);

			// Clean path (strip query params for clean aggregation)
			const cleanPath = params.path.split('?')[0].split('#')[0] || '/';

			// Resolve title if missing for blog articles
			let resolvedTitle = params.title ? params.title.substring(0, 255) : null;
			if (!resolvedTitle && cleanPath.startsWith('/blog/')) {
				const postSlug = cleanPath.replace('/blog/', '').replace(/\/$/, '');
				if (postSlug) {
					const [post] = await db
						.select({ title: posts.title })
						.from(posts)
						.where(and(eq(posts.tenantId, params.tenantId), eq(posts.slug, postSlug)))
						.limit(1);
					if (post?.title) {
						resolvedTitle = post.title;
					}
				}
			}

			// Generate daily rotating salted hash (Zero Cookie, Zero PII)
			const now = new Date();
			const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
			const salt = process.env.APP_SECRET || process.env.DATABASE_URL || 'salt_telemetry';
			const rawVisitorString = `${params.ipAddress || 'unknown'}-${params.userAgent || ''}-${params.tenantId}-${todayStr}-${salt}`;
			const visitorHash = crypto
				.createHash('sha256')
				.update(rawVisitorString)
				.digest('hex')
				.substring(0, 16);

			const id = crypto.randomUUID();

			await db.insert(analyticsPageviews).values({
				id,
				tenantId: params.tenantId,
				path: cleanPath,
				title: resolvedTitle,
				referrer: params.referrer ? params.referrer.substring(0, 500) : null,
				referrerDomain,
				referrerType,
				visitorHash,
				browser,
				os,
				device,
				country: params.country || null
			});

			// Heartbeat active visitor for live indicator (TTL 300s / 5 minutes)
			await cacheSet(`analytics:live:${params.tenantId}:${visitorHash}`, '1', 300);

			// Increment views count on blog post if path is an article
			if (cleanPath.startsWith('/blog/')) {
				const postSlug = cleanPath.replace('/blog/', '').replace(/\/$/, '');
				if (postSlug) {
					await db
						.update(posts)
						.set({ viewsCount: sql`${posts.viewsCount} + 1` })
						.where(and(eq(posts.tenantId, params.tenantId), eq(posts.slug, postSlug)))
						.catch(() => {});
				}
			}

			return true;
		} catch (error) {
			console.error('Error recording pageview:', error);
			return false;
		}
	},

	/**
	 * Retrieve analytics dashboard metrics & breakdowns
	 */
	async getAnalyticsDashboard(
		tenantId: string,
		range: AnalyticsRange = '7d',
		locale: string = 'id'
	): Promise<AnalyticsDashboardData> {
		const cacheKey = `analytics:dash:${tenantId}:${range}:${locale}`;
		const cached = await cacheGet<AnalyticsDashboardData>(cacheKey);
		if (cached) {
			return cached;
		}

		const now = new Date();
		let startDate = new Date();

		if (range === 'today') {
			startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
		} else if (range === '7d') {
			startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
			startDate.setHours(0, 0, 0, 0);
		} else if (range === '30d') {
			startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
			startDate.setHours(0, 0, 0, 0);
		} else if (range === 'this_month') {
			startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
		}

		// 1. Fetch raw records for the period
		const records = await db
			.select()
			.from(analyticsPageviews)
			.where(
				and(
					eq(analyticsPageviews.tenantId, tenantId),
					gte(analyticsPageviews.createdAt, startDate)
				)
			)
			.orderBy(desc(analyticsPageviews.createdAt));

		const totalViews = records.length;
		const uniqueVisitorsSet = new Set(records.map((r) => r.visitorHash));
		const uniqueVisitors = uniqueVisitorsSet.size;

		// Calculate active live visitors in last 5 minutes
		const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
		const liveVisitorsSet = new Set(
			records.filter((r) => new Date(r.createdAt) >= fiveMinutesAgo).map((r) => r.visitorHash)
		);
		const liveVisitors = liveVisitorsSet.size;

		// Days count for average calculation
		const daysElapsed = Math.max(
			1,
			Math.ceil((now.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000))
		);
		const avgDailyViews = Math.round(totalViews / daysElapsed);

		// 2. Timeline Aggregation
		const timeline: TimelineDataPoint[] = [];

		if (range === 'today') {
			// Hourly breakdown (00:00 to 23:00)
			const hourlyMap = new Map<number, { views: number; visitors: Set<string> }>();
			for (let h = 0; h < 24; h++) {
				hourlyMap.set(h, { views: 0, visitors: new Set() });
			}

			for (const r of records) {
				const d = new Date(r.createdAt);
				const hour = d.getHours();
				const bucket = hourlyMap.get(hour);
				if (bucket) {
					bucket.views++;
					bucket.visitors.add(r.visitorHash);
				}
			}

			for (let h = 0; h < 24; h++) {
				const bucket = hourlyMap.get(h)!;
				const hourLabel = `${h.toString().padStart(2, '0')}:00`;
				timeline.push({
					key: h.toString(),
					label: hourLabel,
					views: bucket.views,
					visitors: bucket.visitors.size
				});
			}
		} else {
			// Daily breakdown
			const numDays = range === '7d' ? 7 : range === '30d' ? 30 : daysElapsed;
			const dailyMap = new Map<string, { label: string; views: number; visitors: Set<string> }>();
			const dateLocale = locale === 'en' ? 'en-US' : 'id-ID';

			function getLocalDateKey(d: Date): string {
				const year = d.getFullYear();
				const month = String(d.getMonth() + 1).padStart(2, '0');
				const day = String(d.getDate()).padStart(2, '0');
				return `${year}-${month}-${day}`;
			}

			// Initialize buckets in chronological order using local calendar dates
			for (let i = numDays - 1; i >= 0; i--) {
				const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
				const dateKey = getLocalDateKey(d);
				const label = d.toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' });
				dailyMap.set(dateKey, { label, views: 0, visitors: new Set() });
			}

			for (const r of records) {
				const d = new Date(r.createdAt);
				const dateKey = getLocalDateKey(d);
				const bucket = dailyMap.get(dateKey);
				if (bucket) {
					bucket.views++;
					bucket.visitors.add(r.visitorHash);
				}
			}

			for (const [key, bucket] of dailyMap.entries()) {
				timeline.push({
					key,
					label: bucket.label,
					views: bucket.views,
					visitors: bucket.visitors.size
				});
			}
		}

		// 3. Top Pages Aggregation
		const pagesMap = new Map<string, { title: string | null; views: number; visitors: Set<string> }>();
		for (const r of records) {
			const existing = pagesMap.get(r.path);
			if (existing) {
				existing.views++;
				if (r.title && !existing.title) existing.title = r.title;
				existing.visitors.add(r.visitorHash);
			} else {
				pagesMap.set(r.path, {
					title: r.title,
					views: 1,
					visitors: new Set([r.visitorHash])
				});
			}
		}

		const topPages: TopPageItem[] = Array.from(pagesMap.entries())
			.map(([path, data]) => ({
				path,
				title: data.title,
				views: data.views,
				visitors: data.visitors.size,
				percentage: totalViews > 0 ? Math.round((data.views / totalViews) * 100) : 0
			}))
			.sort((a, b) => b.views - a.views)
			.slice(0, 10);

		// 4. Top Referrers Aggregation
		const referrersMap = new Map<string, { type: string; count: number }>();
		for (const r of records) {
			const domain = r.referrerDomain || 'direct';
			const existing = referrersMap.get(domain);
			if (existing) {
				existing.count++;
			} else {
				referrersMap.set(domain, { type: r.referrerType, count: 1 });
			}
		}

		const topReferrers: TopReferrerItem[] = Array.from(referrersMap.entries())
			.map(([domain, data]) => ({
				domain,
				type: data.type,
				count: data.count,
				percentage: totalViews > 0 ? Math.round((data.count / totalViews) * 100) : 0
			}))
			.sort((a, b) => b.count - a.count)
			.slice(0, 8);

		// Primary external/search referrer for KPI
		const externalReferrers = topReferrers.filter((ref) => ref.domain !== 'direct' && ref.domain !== 'internal');
		const topReferrer = externalReferrers[0]?.domain || (topReferersHasDirect(topReferrers) ? 'direct' : '-');

		function topReferersHasDirect(refs: TopReferrerItem[]) {
			return refs.some((r) => r.domain === 'direct');
		}

		// 5. Devices Breakdown
		const devicesMap = new Map<string, number>();
		for (const r of records) {
			devicesMap.set(r.device, (devicesMap.get(r.device) || 0) + 1);
		}
		const devices: DistributionItem[] = Array.from(devicesMap.entries())
			.map(([name, count]) => ({
				name,
				count,
				percentage: totalViews > 0 ? Math.round((count / totalViews) * 100) : 0
			}))
			.sort((a, b) => b.count - a.count);

		// 6. Browsers Breakdown
		const browsersMap = new Map<string, number>();
		for (const r of records) {
			const b = r.browser || 'Other';
			browsersMap.set(b, (browsersMap.get(b) || 0) + 1);
		}
		const browsers: DistributionItem[] = Array.from(browsersMap.entries())
			.map(([name, count]) => ({
				name,
				count,
				percentage: totalViews > 0 ? Math.round((count / totalViews) * 100) : 0
			}))
			.sort((a, b) => b.count - a.count)
			.slice(0, 5);

		// 7. Operating Systems Breakdown
		const osMap = new Map<string, number>();
		for (const r of records) {
			const osName = r.os || 'Other';
			osMap.set(osName, (osMap.get(osName) || 0) + 1);
		}
		const operatingSystems: DistributionItem[] = Array.from(osMap.entries())
			.map(([name, count]) => ({
				name,
				count,
				percentage: totalViews > 0 ? Math.round((count / totalViews) * 100) : 0
			}))
			.sort((a, b) => b.count - a.count)
			.slice(0, 5);

		// 8. Recent Visits (10 latest)
		const recentVisits: RecentVisitItem[] = records.slice(0, 10).map((r) => ({
			path: r.path,
			title: r.title,
			referrerDomain: r.referrerDomain,
			browser: r.browser,
			os: r.os,
			device: r.device,
			createdAt: r.createdAt
		}));

		const result: AnalyticsDashboardData = {
			range,
			totalViews,
			uniqueVisitors,
			avgDailyViews,
			liveVisitors,
			topReferrer,
			timeline,
			topPages,
			topReferrers,
			devices,
			browsers,
			operatingSystems,
			recentVisits
		};

		// Cache for 30 seconds
		await cacheSet(cacheKey, result, 30);

		return result;
	},

	/**
	 * Export analytics data to CSV string with UTF-8 BOM
	 */
	async exportAnalyticsCsv(
		tenantId: string,
		range: AnalyticsRange = '30d',
		locale: string = 'id'
	): Promise<string> {
		const data = await this.getAnalyticsDashboard(tenantId, range, locale);
		const isEn = locale === 'en';

		let csv = '\uFEFF'; // UTF-8 BOM for Excel
		csv += isEn ? `WEB TRAFFIC ANALYTICS REPORT\n` : `LAPORAN ANALITIK LALU LINTAS WEB\n`;
		csv += isEn
			? `Period: ${data.range} | Generated: ${new Date().toLocaleString('en-US')}\n\n`
			: `Periode: ${data.range} | Dibuat: ${new Date().toLocaleString('id-ID')}\n\n`;

		csv += isEn ? `CORE METRICS SUMMARY\n` : `RINGKASAN METRIK UTAMA\n`;
		csv += isEn
			? `Total Pageviews,${data.totalViews}\nUnique Visitors,${data.uniqueVisitors}\nAverage Daily Visits,${data.avgDailyViews}\nTop Traffic Referrer,${sanitizeCsvCell(data.topReferrer)}\n\n`
			: `Total Tayangan Halaman (Pageviews),${data.totalViews}\nPengunjung Unik (Unique Visitors),${data.uniqueVisitors}\nRata-rata Kunjungan per Hari,${data.avgDailyViews}\nSumber Rujukan Teratas,${sanitizeCsvCell(data.topReferrer)}\n\n`;

		csv += isEn ? `TRAFFIC TRENDS\nDate/Time,Pageviews,Unique Visitors\n` : `TREN LALU LINTAS HARIAN\nTanggal/Waktu,Tayangan Halaman,Pengunjung Unik\n`;
		for (const point of data.timeline) {
			csv += `${sanitizeCsvCell(point.label)},${point.views},${point.visitors}\n`;
		}
		csv += `\n`;

		csv += isEn ? `TOP PAGES & ARTICLES\nPage Path,Title,Views,Unique Visitors,Share (%)\n` : `HALAMAN & ARTIKEL TERPOPULER\nPath Halaman,Judul,Tayangan,Pengunjung Unik,Persentase (%)\n`;
		for (const page of data.topPages) {
			csv += `${sanitizeCsvCell(page.path)},${sanitizeCsvCell(page.title || '-')},${page.views},${page.visitors},${page.percentage}%\n`;
		}
		csv += `\n`;

		csv += isEn ? `TRAFFIC SOURCES & REFERRERS\nReferrer Domain,Category,Visits,Share (%)\n` : `SUMBER RUJUKAN TRAFIK\nDomain Rujukan,Kategori,Jumlah Kunjungan,Persentase (%)\n`;
		for (const ref of data.topReferrers) {
			csv += `${sanitizeCsvCell(ref.domain)},${sanitizeCsvCell(ref.type)},${ref.count},${ref.percentage}%\n`;
		}

		return csv;
	},

	/**
	 * Install Plugin Tables (DDL runner for Web Analytics)
	 */
	async installPluginTables(): Promise<void> {
		await db.execute(sql`
			CREATE TABLE IF NOT EXISTS \`analytics_pageviews\` (
				\`id\` VARCHAR(36) PRIMARY KEY,
				\`tenant_id\` VARCHAR(36) NOT NULL,
				\`path\` VARCHAR(255) NOT NULL,
				\`title\` VARCHAR(255) NULL,
				\`referrer\` VARCHAR(500) NULL,
				\`referrer_domain\` VARCHAR(120) NULL,
				\`referrer_type\` ENUM('direct', 'search', 'social', 'internal', 'external') NOT NULL DEFAULT 'direct',
				\`visitor_hash\` VARCHAR(32) NOT NULL,
				\`browser\` VARCHAR(50) NULL,
				\`os\` VARCHAR(50) NULL,
				\`device\` ENUM('desktop', 'mobile', 'tablet') NOT NULL DEFAULT 'desktop',
				\`country\` VARCHAR(50) NULL DEFAULT 'ID',
				\`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
				INDEX \`idx_analytics_tenant_date\` (\`tenant_id\`, \`created_at\`),
				INDEX \`idx_analytics_tenant_path\` (\`tenant_id\`, \`path\`),
				INDEX \`idx_analytics_tenant_referrer\` (\`tenant_id\`, \`referrer_domain\`),
				INDEX \`idx_analytics_visitor\` (\`tenant_id\`, \`visitor_hash\`, \`created_at\`),
				CONSTRAINT \`fk_analytics_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
	},

	/**
	 * Uninstall Plugin Tables
	 */
	async uninstallPluginTables(purgeData = false): Promise<void> {
		if (purgeData) {
			await db.execute(sql`DROP TABLE IF EXISTS \`analytics_pageviews\`;`);
		}
	}
};
