<script lang="ts">
	import type { TimelineDataPoint } from '$lib/server/services/analytics.service';
	import { i18n } from '$lib/stores/i18n.svelte';

	interface Props {
		timeline: TimelineDataPoint[];
	}

	let { timeline = [] }: Props = $props();

	// SVG Dimensions
	const svgWidth = 800;
	const svgHeight = 220;
	const padding = { top: 20, right: 24, bottom: 35, left: 36 };

	const chartWidth = svgWidth - padding.left - padding.right;
	const chartHeight = svgHeight - padding.top - padding.bottom;

	// Hover interaction state
	let hoveredIndex = $state<number | null>(null);

	const hasAnyData = $derived.by(() => {
		return timeline.some((d) => d.views > 0 || d.visitors > 0);
	});

	const maxVal = $derived.by(() => {
		if (timeline.length === 0 || !hasAnyData) return 10;
		const maxInViews = Math.max(...timeline.map((d) => d.views), 0);
		const maxInVisitors = Math.max(...timeline.map((d) => d.visitors), 0);
		const peak = Math.max(maxInViews, maxInVisitors);
		return peak === 0 ? 10 : Math.ceil(peak * 1.2);
	});

	// Compute coordinate points
	const points = $derived.by(() => {
		if (timeline.length === 0) return [];
		const stepX = timeline.length > 1 ? chartWidth / (timeline.length - 1) : chartWidth / 2;

		return timeline.map((d, i) => {
			const x = padding.left + (timeline.length === 1 ? chartWidth / 2 : i * stepX);
			const yViews = padding.top + chartHeight - (d.views / maxVal) * chartHeight;
			const yVisitors = padding.top + chartHeight - (d.visitors / maxVal) * chartHeight;
			return {
				x,
				yViews,
				yVisitors,
				data: d
			};
		});
	});

	// Smooth curved paths
	const viewsPath = $derived.by(() => {
		if (!hasAnyData || points.length === 0) return '';
		if (points.length === 1) return `M ${points[0].x} ${points[0].yViews}`;

		let d = `M ${points[0].x} ${points[0].yViews}`;
		for (let i = 0; i < points.length - 1; i++) {
			const p0 = points[i];
			const p1 = points[i + 1];
			const cx = (p0.x + p1.x) / 2;
			d += ` C ${cx} ${p0.yViews}, ${cx} ${p1.yViews}, ${p1.x} ${p1.yViews}`;
		}
		return d;
	});

	const viewsAreaPath = $derived.by(() => {
		if (!hasAnyData || points.length === 0) return '';
		const baseline = padding.top + chartHeight;
		const first = points[0];
		const last = points[points.length - 1];
		return `${viewsPath} L ${last.x} ${baseline} L ${first.x} ${baseline} Z`;
	});

	const visitorsPath = $derived.by(() => {
		if (!hasAnyData || points.length === 0) return '';
		if (points.length === 1) return `M ${points[0].x} ${points[0].yVisitors}`;

		let d = `M ${points[0].x} ${points[0].yVisitors}`;
		for (let i = 0; i < points.length - 1; i++) {
			const p0 = points[i];
			const p1 = points[i + 1];
			const cx = (p0.x + p1.x) / 2;
			d += ` C ${cx} ${p0.yVisitors}, ${cx} ${p1.yVisitors}, ${p1.x} ${p1.yVisitors}`;
		}
		return d;
	});

	// Y-axis tick values (4 steps)
	const yTicks = $derived(
		hasAnyData
			? [
					Math.round(maxVal),
					Math.round((maxVal * 2) / 3),
					Math.round(maxVal / 3),
					0
				]
			: ['', '', '', '0']
	);

	function handleMouseMove(e: MouseEvent) {
		if (!hasAnyData || points.length === 0) return;

		const target = e.currentTarget as SVGSVGElement;
		const rect = target.getBoundingClientRect();
		const mouseX = ((e.clientX - rect.left) / rect.width) * svgWidth;

		let closestIdx = 0;
		let minDiff = Infinity;

		points.forEach((p, idx) => {
			const diff = Math.abs(p.x - mouseX);
			if (diff < minDiff) {
				minDiff = diff;
				closestIdx = idx;
			}
		});

		hoveredIndex = closestIdx;
	}

	function handleMouseLeave() {
		hoveredIndex = null;
	}
</script>

<div class="relative w-full overflow-hidden select-none">
	<!-- Chart Header Legend -->
	<div class="flex items-center justify-between gap-4 mb-3 text-xs">
		<div class="flex items-center gap-4">
			<div class="flex items-center gap-1.5">
				<span class="w-3 h-3 rounded-md bg-indigo-600 dark:bg-indigo-500 inline-block shadow-xs"></span>
				<span class="font-semibold text-slate-700 dark:text-slate-300">
					{i18n.t.analytics.chart.pageviews}
				</span>
			</div>
			<div class="flex items-center gap-1.5">
				<span class="w-3 h-3 rounded-md bg-emerald-500 dark:bg-emerald-400 inline-block shadow-xs"></span>
				<span class="font-semibold text-slate-700 dark:text-slate-300">
					{i18n.t.analytics.chart.visitors}
				</span>
			</div>
		</div>

		{#if hoveredIndex !== null && points[hoveredIndex]}
			<div class="flex items-center gap-3 text-xs font-mono font-medium text-slate-500 dark:text-slate-400 animate-in fade-in duration-150">
				<span>{points[hoveredIndex].data.label}</span>
				<span class="text-indigo-600 dark:text-indigo-400 font-bold">{points[hoveredIndex].data.views} views</span>
				<span class="text-emerald-600 dark:text-emerald-400 font-bold">{points[hoveredIndex].data.visitors} unq</span>
			</div>
		{/if}
	</div>

	<!-- SVG Chart Canvas -->
	<svg
		role="img"
		aria-label="Grafik Tren Lalu Lintas"
		viewBox="0 0 {svgWidth} {svgHeight}"
		class="w-full h-auto overflow-visible cursor-crosshair"
		onmousemove={handleMouseMove}
		onmouseleave={handleMouseLeave}
	>
		<defs>
			<!-- Linear gradient for Pageviews Area -->
			<linearGradient id="pageviewsGradient" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0%" stop-color="#6366f1" stop-opacity="0.32" />
				<stop offset="100%" stop-color="#6366f1" stop-opacity="0.0" />
			</linearGradient>

			<!-- Linear gradient for Grid strokes -->
			<linearGradient id="gridGradient" x1="0" y1="0" x2="1" y2="0">
				<stop offset="0%" stop-color="currentColor" stop-opacity="0.06" />
				<stop offset="100%" stop-color="currentColor" stop-opacity="0.06" />
			</linearGradient>
		</defs>

		<!-- Horizontal Gridlines & Y Labels -->
		{#each yTicks as tick, idx}
			{@const y = padding.top + (idx / 3) * chartHeight}
			<line
				x1={padding.left}
				y1={y}
				x2={svgWidth - padding.right}
				y2={y}
				stroke="currentColor"
				stroke-dasharray="3 3"
				class="text-slate-200 dark:text-slate-800"
				stroke-width="1"
			/>
			<text
				x={padding.left - 8}
				y={y + 3}
				text-anchor="end"
				class="text-[10px] font-mono fill-slate-400 dark:fill-slate-500"
			>
				{tick}
			</text>
		{/each}

		<!-- Area Fill under Pageviews -->
		{#if viewsAreaPath}
			<path d={viewsAreaPath} fill="url(#pageviewsGradient)" />
		{/if}

		<!-- Pageviews Curved Line -->
		{#if viewsPath}
			<path
				d={viewsPath}
				fill="none"
				stroke="#6366f1"
				stroke-width="2.5"
				stroke-linecap="round"
				stroke-linejoin="round"
				class="transition-all duration-300"
			/>
		{/if}

		<!-- Unique Visitors Curved Line -->
		{#if visitorsPath}
			<path
				d={visitorsPath}
				fill="none"
				stroke="#10b981"
				stroke-width="2"
				stroke-dasharray="5 3"
				stroke-linecap="round"
				stroke-linejoin="round"
				class="transition-all duration-300"
			/>
		{/if}

		<!-- X-Axis Labels -->
		{#each points as p, i}
			{#if timeline.length <= 14 || i % Math.ceil(timeline.length / 10) === 0 || i === timeline.length - 1}
				<text
					x={p.x}
					y={svgHeight - 10}
					text-anchor="middle"
					class="text-[10px] font-sans fill-slate-400 dark:fill-slate-500"
				>
					{p.data.label}
				</text>
			{/if}
		{/each}

		<!-- Empty state watermark when zero data -->
		{#if !hasAnyData}
			<text
				x={svgWidth / 2}
				y={padding.top + chartHeight / 2}
				text-anchor="middle"
				class="text-xs font-medium fill-slate-400 dark:fill-slate-600"
			>
				{i18n.t.analytics.chart.noData}
			</text>
		{/if}

		<!-- Interactive Hover Crosshair & Dots -->
		{#if hasAnyData && hoveredIndex !== null && points[hoveredIndex]}
			{@const hp = points[hoveredIndex]}
			<!-- Vertical Guide Line -->
			<line
				x1={hp.x}
				y1={padding.top}
				x2={hp.x}
				y2={padding.top + chartHeight}
				stroke="#6366f1"
				stroke-width="1.5"
				stroke-dasharray="2 2"
				opacity="0.75"
			/>

			<!-- Pageviews Point -->
			<circle
				cx={hp.x}
				cy={hp.yViews}
				r="5"
				fill="#6366f1"
				stroke="#ffffff"
				stroke-width="2"
				class="shadow-lg"
			/>

			<!-- Visitors Point -->
			<circle
				cx={hp.x}
				cy={hp.yVisitors}
				r="4.5"
				fill="#10b981"
				stroke="#ffffff"
				stroke-width="2"
				class="shadow-lg"
			/>
		{/if}
	</svg>
</div>
