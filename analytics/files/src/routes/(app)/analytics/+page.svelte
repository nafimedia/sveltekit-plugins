<script lang="ts">
	import {
		ChartColumn,
		Eye,
		Users,
		TrendingUp,
		Globe,
		Download,
		Monitor,
		Smartphone,
		Tablet,
		Compass,
		Cpu,
		ExternalLink,
		Clock,
		Calendar,
		FileText,
		Radio
	} from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { i18n } from '$lib/stores/i18n.svelte';
	import AnalyticsChart from '$lib/components/analytics/AnalyticsChart.svelte';
	import TablePagination from '$lib/components/ui/TablePagination.svelte';
	import { paginateItems } from '$lib/utils/pagination';
	import type { PageData } from './$types';
	import type { AnalyticsRange } from '$lib/server/services/analytics.service';

	let { data }: { data: PageData } = $props();

	let isChangingRange = $state(false);
	let topPagesPage = $state(1);
	let topPagesSize = $state(10);
	let pagedTopPages = $derived(paginateItems(data.analytics.topPages, topPagesPage, topPagesSize));

	function changeRange(range: AnalyticsRange) {
		if (data.currentRange === range) return;
		isChangingRange = true;
		goto(`?range=${range}`, { keepFocus: true, noScroll: true }).finally(() => {
			isChangingRange = false;
		});
	}

	function formatTimeAgo(dateInput: Date | string): string {
		const d = new Date(dateInput);
		const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
		if (seconds < 60) return i18n.t.analytics.recent.justNow;
		const minutes = Math.floor(seconds / 60);
		if (minutes < 60) return `${minutes}m`;
		const hours = Math.floor(minutes / 60);
		const isEn = i18n.locale === 'en';
		if (hours < 24) return `${hours}${isEn ? 'h' : 'j'}`;
		return d.toLocaleDateString(isEn ? 'en-US' : 'id-ID', { day: 'numeric', month: 'short' });
	}

	function getDeviceIcon(device: string) {
		switch (device.toLowerCase()) {
			case 'mobile':
				return Smartphone;
			case 'tablet':
				return Tablet;
			default:
				return Monitor;
		}
	}

	function getReferrerCategoryBadge(type: string): { label: string; color: string } {
		switch (type) {
			case 'search':
				return { label: 'Search', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' };
			case 'social':
				return { label: 'Social', color: 'bg-pink-50 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300 border-pink-200 dark:border-pink-800' };
			case 'direct':
				return { label: 'Direct', color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-800' };
			case 'internal':
				return { label: 'Internal', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' };
			default:
				return { label: 'Referral', color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800' };
		}
	}
</script>

<svelte:head>
	<title>{i18n.t.analytics.title} - Enterprise Portal</title>
</svelte:head>

<div class="space-y-6 animate-in fade-in duration-300">
	<!-- Page Header & Action Controls -->
	<div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
		<div>
			<div class="flex items-center gap-2">
				<div class="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
					<ChartColumn class="w-4 h-4" />
				</div>
				<div>
					<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
						<span>{i18n.t.analytics.title}</span>
						<!-- Live Realtime Visitors Pill -->
						<div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shadow-2xs">
							<span class="relative flex h-1.5 w-1.5">
								<span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
								<span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
							</span>
							<span>{data.analytics.liveVisitors} {i18n.t.analytics.liveVisitors}</span>
						</div>
					</h1>
				</div>
			</div>
		</div>

		<!-- Date Range Toggle & Export Button -->
		<div class="flex flex-wrap items-center gap-2">
			<!-- Range Toggle Tabs -->
			<div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium">
				{#each [
					{ id: 'today', label: i18n.t.analytics.ranges.today },
					{ id: '7d', label: i18n.t.analytics.ranges.last7Days },
					{ id: '30d', label: i18n.t.analytics.ranges.last30Days },
					{ id: 'this_month', label: i18n.t.analytics.ranges.thisMonth }
				] as r}
					<button
						type="button"
						onclick={() => changeRange(r.id as AnalyticsRange)}
						disabled={isChangingRange}
						class="px-2.5 py-1 rounded-lg text-xs transition-all cursor-pointer {data.currentRange === r.id
							? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold shadow-xs'
							: 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
					>
						{r.label}
					</button>
				{/each}
			</div>

			<!-- CSV Export Button -->
			<a
				href="/analytics/export?range={data.currentRange}"
				download
				class="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
			>
				<Download class="w-3.5 h-3.5" />
				<span>{i18n.t.analytics.exportReport}</span>
			</a>
		</div>
	</div>

	<!-- 4 Core Metric KPI Cards -->
	<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
		<!-- 1. Total Pageviews -->
		<div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs relative overflow-hidden group">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{i18n.t.analytics.metrics.pageviews}
				</span>
				<div class="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
					<Eye class="w-3.5 h-3.5" />
				</div>
			</div>
			<div class="mt-2">
				<span class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono">
					{data.analytics.totalViews.toLocaleString('id-ID')}
				</span>
				<p class="text-[11px] text-slate-400 mt-0.5">
					{i18n.t.analytics.metrics.pageviewsDesc}
				</p>
			</div>
		</div>

		<!-- 2. Unique Visitors -->
		<div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs relative overflow-hidden group">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{i18n.t.analytics.metrics.uniqueVisitors}
				</span>
				<div class="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
					<Users class="w-3.5 h-3.5" />
				</div>
			</div>
			<div class="mt-2">
				<span class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono">
					{data.analytics.uniqueVisitors.toLocaleString('id-ID')}
				</span>
				<p class="text-[11px] text-slate-400 mt-0.5">
					{i18n.t.analytics.metrics.uniqueVisitorsDesc}
				</p>
			</div>
		</div>

		<!-- 3. Avg. Daily Views -->
		<div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs relative overflow-hidden group">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{i18n.t.analytics.metrics.avgDaily}
				</span>
				<div class="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
					<TrendingUp class="w-3.5 h-3.5" />
				</div>
			</div>
			<div class="mt-2">
				<span class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-mono">
					{data.analytics.avgDailyViews.toLocaleString('id-ID')}
				</span>
				<p class="text-[11px] text-slate-400 mt-0.5">
					{i18n.t.analytics.metrics.avgDailyDesc}
				</p>
			</div>
		</div>

		<!-- 4. Top Referrer Source -->
		<div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs relative overflow-hidden group">
			<div class="flex items-center justify-between">
				<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{i18n.t.analytics.metrics.topReferrer}
				</span>
				<div class="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
					<Globe class="w-3.5 h-3.5" />
				</div>
			</div>
			<div class="mt-2">
				<span class="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate block">
					{data.analytics.topReferrer === 'direct'
						? i18n.t.analytics.referrers.direct
						: data.analytics.topReferrer === '-'
							? '-'
							: data.analytics.topReferrer}
				</span>
				<p class="text-[11px] text-slate-400 mt-0.5">
					{i18n.t.analytics.metrics.topReferrerDesc}
				</p>
			</div>
		</div>
	</div>

	<!-- Interactive Timeline Curve Chart Card -->
	<div class="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
		<div class="flex items-center justify-between mb-4">
			<div class="flex items-center gap-2">
				<Calendar class="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
				<h3 class="font-bold text-sm text-slate-900 dark:text-white">
					{i18n.t.analytics.chart.title}
				</h3>
			</div>
		</div>

		<AnalyticsChart timeline={data.analytics.timeline} />
	</div>

	<!-- 2 Columns Grid: Top Content & Referrers vs Devices & Platforms -->
	<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
		<!-- Left Column: Top Pages & Referrers (Span 2) -->
		<div class="lg:col-span-2 space-y-6">
			<!-- Top Pages & Articles Table -->
			<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
				<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
					<div class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
						<FileText class="w-4 h-4 text-indigo-500" />
						<span>{i18n.t.analytics.topPages.title}</span>
					</div>
					<span class="text-xs text-slate-400">{data.analytics.topPages.length} item</span>
				</div>

				{#if data.analytics.topPages.length === 0}
					<div class="py-10 text-center text-xs text-slate-400">
						{i18n.t.analytics.topPages.noData}
					</div>
				{:else}
					<div class="overflow-x-auto">
						<table class="w-full text-left text-xs">
							<thead>
								<tr class="text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-2">
									<th class="py-2 font-semibold">{i18n.t.analytics.topPages.path}</th>
									<th class="py-2 text-right font-semibold">{i18n.t.analytics.topPages.views}</th>
									<th class="py-2 text-right font-semibold">{i18n.t.analytics.topPages.visitors}</th>
									<th class="py-2 text-right font-semibold w-24">{i18n.t.analytics.topPages.share}</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-slate-100 dark:divide-slate-800/60">
								{#each pagedTopPages as page}
									<tr class="group hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
										<td class="py-2.5 pr-3">
											<div class="flex items-center gap-2">
												<a
													href={page.path}
													target="_blank"
													rel="noopener noreferrer"
													class="font-medium text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors flex items-center gap-1 max-w-sm truncate"
													title={page.title || page.path}
												>
													<span class="truncate">{page.title || page.path}</span>
													<ExternalLink class="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
												</a>
											</div>
											{#if page.title && page.path !== '/'}
												<span class="text-[10px] text-slate-400 font-mono block truncate">{page.path}</span>
											{/if}
										</td>
										<td class="py-2.5 text-right font-mono font-bold text-slate-800 dark:text-slate-200">
											{page.views.toLocaleString('id-ID')}
										</td>
										<td class="py-2.5 text-right font-mono text-slate-500">
											{page.visitors.toLocaleString('id-ID')}
										</td>
										<td class="py-2.5 text-right">
											<div class="flex items-center justify-end gap-2">
												<div class="w-12 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
													<div
														class="h-full bg-indigo-600 rounded-full"
														style="width: {page.percentage}%;"
													></div>
												</div>
												<span class="text-[11px] font-mono text-slate-500 w-7">{page.percentage}%</span>
											</div>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					<TablePagination totalItems={data.analytics.topPages.length} bind:currentPage={topPagesPage} bind:pageSize={topPagesSize} />
				{/if}
			</div>

			<!-- Top Referrers / Traffic Sources Breakdown -->
			<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
				<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
					<div class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
						<Globe class="w-4 h-4 text-emerald-500" />
						<span>{i18n.t.analytics.referrers.title}</span>
					</div>
					<span class="text-xs text-slate-400">{data.analytics.topReferrers.length} sumber</span>
				</div>

				{#if data.analytics.topReferrers.length === 0}
					<div class="py-10 text-center text-xs text-slate-400">
						{i18n.t.analytics.referrers.noData}
					</div>
				{:else}
					<div class="space-y-3">
						{#each data.analytics.topReferrers as ref}
							{@const badge = getReferrerCategoryBadge(ref.type)}
							<div class="flex items-center justify-between gap-3 text-xs">
								<div class="flex items-center gap-2 min-w-0">
									<span class="px-2 py-0.5 rounded-md text-[10px] font-semibold border {badge.color}">
										{badge.label}
									</span>
									<span class="font-medium text-slate-900 dark:text-white truncate">
										{ref.domain === 'direct' ? i18n.t.analytics.referrers.direct : ref.domain}
									</span>
								</div>
								<div class="flex items-center gap-3 shrink-0">
									<div class="w-24 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
										<div
											class="h-full bg-emerald-500 rounded-full"
											style="width: {ref.percentage}%;"
										></div>
									</div>
									<span class="font-mono font-bold text-slate-800 dark:text-slate-200 w-12 text-right">
										{ref.count.toLocaleString('id-ID')}
									</span>
									<span class="text-[11px] font-mono text-slate-400 w-8 text-right">{ref.percentage}%</span>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		</div>

		<!-- Right Column: Devices, Platforms & Realtime Feed (Span 1) -->
		<div class="space-y-6">
			<!-- Device Distribution Card -->
			<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
				<div class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
					<Monitor class="w-4 h-4 text-purple-500" />
					<span>{i18n.t.analytics.platforms.devicesTitle}</span>
				</div>

				{#if data.analytics.devices.length === 0}
					<div class="py-6 text-center text-xs text-slate-400">
						{i18n.t.analytics.platforms.noData}
					</div>
				{:else}
					<div class="space-y-3">
						{#each data.analytics.devices as dev}
							{@const SvelteComponent = getDeviceIcon(dev.name)}
							<div class="space-y-1">
								<div class="flex items-center justify-between text-xs">
									<div class="flex items-center gap-2 text-slate-700 dark:text-slate-300 capitalize">
										<SvelteComponent class="w-3.5 h-3.5 text-slate-400" />
										<span>{dev.name === 'desktop' ? i18n.t.analytics.platforms.desktop : dev.name === 'mobile' ? i18n.t.analytics.platforms.mobile : i18n.t.analytics.platforms.tablet}</span>
									</div>
									<div class="flex items-center gap-2 font-mono">
										<span class="font-bold text-slate-900 dark:text-white">{dev.count}</span>
										<span class="text-slate-400 text-[11px]">({dev.percentage}%)</span>
									</div>
								</div>
								<div class="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
									<div class="h-full bg-purple-500 rounded-full" style="width: {dev.percentage}%;"></div>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Browsers & OS Breakdown -->
			<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
				<div class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
					<Compass class="w-4 h-4 text-blue-500" />
					<span>{i18n.t.analytics.platforms.browsersTitle}</span>
				</div>

				{#if data.analytics.browsers.length === 0 && data.analytics.operatingSystems.length === 0}
					<div class="py-6 text-center text-xs text-slate-400">
						{i18n.t.analytics.platforms.noData}
					</div>
				{:else}
					<div class="space-y-2.5 text-xs">
						{#each data.analytics.browsers as b}
							<div class="flex items-center justify-between">
								<span class="text-slate-600 dark:text-slate-400">{b.name}</span>
								<div class="flex items-center gap-2 font-mono">
									<span class="font-bold text-slate-800 dark:text-slate-200">{b.count}</span>
									<span class="text-[11px] text-slate-400">({b.percentage}%)</span>
								</div>
							</div>
						{/each}
					</div>

					<div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
						<div class="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
							<Cpu class="w-3.5 h-3.5 text-slate-400" />
							<span>{i18n.t.analytics.platforms.osTitle}</span>
						</div>
						{#each data.analytics.operatingSystems as os}
							<div class="flex items-center justify-between">
								<span class="text-slate-600 dark:text-slate-400">{os.name}</span>
								<div class="flex items-center gap-2 font-mono">
									<span class="font-bold text-slate-800 dark:text-slate-200">{os.count}</span>
									<span class="text-[11px] text-slate-400">({os.percentage}%)</span>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Recent Real-Time Visits Feed -->
			<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
				<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
					<div class="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
						<Clock class="w-4 h-4 text-indigo-500" />
						<span>{i18n.t.analytics.recent.title}</span>
					</div>
				</div>

				{#if data.analytics.recentVisits.length === 0}
					<div class="py-8 text-center text-xs text-slate-400">
						{i18n.t.analytics.recent.noData}
					</div>
				{:else}
					<div class="space-y-3">
						{#each data.analytics.recentVisits as visit}
							<div class="text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800/80 space-y-1">
								<div class="flex items-center justify-between gap-2">
									<span class="font-medium text-slate-900 dark:text-white truncate max-w-45">
										{visit.path}
									</span>
									<span class="text-[10px] text-slate-400 font-mono shrink-0">
										{formatTimeAgo(visit.createdAt)}
									</span>
								</div>
								<div class="flex items-center gap-2 text-[10px] text-slate-400">
									<span>{visit.browser || 'Other'}</span>
									<span>•</span>
									<span>{visit.device}</span>
									<span>•</span>
									<span class="truncate">{visit.referrerDomain || 'direct'}</span>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	</div>
</div>
