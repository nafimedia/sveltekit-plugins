<script lang="ts">
	import type { PageData } from './$types';
	import { page } from '$app/state';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { ShieldCheck, CircleAlert, ArrowLeft } from '@lucide/svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const t = $derived(i18n.t.graduation);
	const tenantName = $derived(
		(page.data as { tenant?: { name?: string } })?.tenant?.name || 'Portal Sekolah'
	);

	function statusLabel(status: string): string {
		const map = t.statuses as Record<string, string>;
		return map[status] || status;
	}
</script>

<svelte:head>
	<title>{t.verifyPageTitle} — {tenantName}</title>
</svelte:head>

<div class="min-h-screen bg-slate-50 dark:bg-slate-950 py-12 px-4 sm:px-6 lg:px-8">
	<div class="max-w-lg mx-auto space-y-5">
		{#if !data.verification.valid || !data.verification.student || !data.verification.period}
			<div
				class="p-8 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-slate-900 shadow-sm text-center space-y-3"
			>
				<CircleAlert class="w-10 h-10 text-rose-500 mx-auto" />
				<h1 class="text-base font-bold text-slate-900 dark:text-white">{t.verifyInvalidTitle}</h1>
				<p class="text-xs text-slate-500 dark:text-slate-400">{t.verifyInvalidDesc}</p>
				<p class="text-xs font-mono text-slate-400 dark:text-slate-500">{data.code}</p>
			</div>
		{:else}
			{@const student = data.verification.student}
			{@const period = data.verification.period}
			<div
				class="p-6 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-slate-900 shadow-sm space-y-5"
			>
				<div class="flex items-start gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
					<div
						class="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0"
					>
						<ShieldCheck class="w-5 h-5" />
					</div>
					<div>
						<span class="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
							{t.verifyValidBadge}
						</span>
						<h1 class="text-base font-bold text-slate-900 dark:text-white">
							{student.fullName}
						</h1>
						<p class="text-xs text-slate-500 dark:text-slate-400">
							{period.schoolName || tenantName} • {period.academicYear}
						</p>
					</div>
				</div>

				<div class="grid grid-cols-2 gap-3 text-xs">
					<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
						<span class="text-slate-500 dark:text-slate-400">{t.nisn}</span>
						<p class="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">{student.nisn}</p>
					</div>
					<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
						<span class="text-slate-500 dark:text-slate-400">{t.classMajorLabel}</span>
						<p class="font-semibold text-slate-900 dark:text-white mt-0.5">
							{student.className || '-'} {student.major ? `(${student.major})` : ''}
						</p>
					</div>
					<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
						<span class="text-slate-500 dark:text-slate-400">{t.sklNumberLabel}</span>
						<p class="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
							{student.sklNumber || student.verificationCode}
						</p>
					</div>
					<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
						<span class="text-slate-500 dark:text-slate-400">{t.decisionBoxLabel}</span>
						<p class="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
							{statusLabel(student.status)}
						</p>
					</div>
				</div>
			</div>
		{/if}

		<div class="text-center">
			<a
				href="/kelulusan"
				class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
			>
				<ArrowLeft class="w-3.5 h-3.5" />
				{t.backToPortal}
			</a>
		</div>
	</div>
</div>
