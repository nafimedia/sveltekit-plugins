<script lang="ts">
	import type { PageData, ActionData } from './$types';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { i18n } from '$lib/stores/i18n.svelte';
	import {
		GraduationCap,
		Clock,
		Search,
		CircleCheck,
		CircleAlert,
		TriangleAlert,
		Printer,
		ShieldCheck,
		Calendar
	} from '@lucide/svelte';

	interface Props {
		data: PageData;
		form: ActionData;
	}

	let { data, form }: Props = $props();

	const t = $derived(i18n.t.graduation);
	const tenantName = $derived(
		(page.data as { tenant?: { name?: string } })?.tenant?.name || 'Portal Sekolah'
	);

	let nisnInput = $state('');
	let birthDateInput = $state('');
	let isSearching = $state(false);

	// Server-synchronized countdown timer
	let nowMs = $state(Date.now());

	$effect(() => {
		const serverNowMs = new Date(data.portal.serverNow).getTime();
		const offsetMs = Number.isNaN(serverNowMs) ? 0 : serverNowMs - Date.now();
		nowMs = Date.now() + offsetMs;

		if (data.portal.reason !== 'countdown') return;
		const timer = setInterval(() => {
			nowMs = Date.now() + offsetMs;
		}, 1000);
		return () => clearInterval(timer);
	});

	const countdown = $derived.by(() => {
		if (!data.portal.period) {
			return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: false };
		}
		const targetMs = new Date(data.portal.period.releaseAt).getTime();
		const diff = Math.max(0, targetMs - nowMs);
		const totalSec = Math.floor(diff / 1000);
		const days = Math.floor(totalSec / 86400);
		const hours = Math.floor((totalSec % 86400) / 3600);
		const minutes = Math.floor((totalSec % 3600) / 60);
		const seconds = totalSec % 60;
		return { days, hours, minutes, seconds, reached: diff === 0 };
	});

	const canOpenLookup = $derived(
		data.portal.isOpen || (data.portal.reason === 'countdown' && countdown.reached)
	);

	function statusBadgeClass(status: string): string {
		if (status === 'passed') return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
		if (status === 'conditional') return 'bg-amber-500/10 text-amber-700 dark:text-amber-300';
		if (status === 'failed') return 'bg-rose-500/10 text-rose-700 dark:text-rose-300';
		return 'bg-slate-500/10 text-slate-600 dark:text-slate-300';
	}

	function statusBannerClass(status: string): string {
		if (status === 'passed') {
			return 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200';
		}
		if (status === 'conditional') {
			return 'border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200';
		}
		if (status === 'failed') {
			return 'border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200';
		}
		return 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-200';
	}

	function statusLabel(status: string): string {
		const map = t.statuses as Record<string, string>;
		return map[status] || status;
	}

	function printSkl() {
		if (typeof window !== 'undefined') {
			window.print();
		}
	}
</script>

<svelte:head>
	<title>{t.portalTitle} — {tenantName}</title>
</svelte:head>

<div class="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4 sm:px-6 lg:px-8">
	<div class="max-w-4xl mx-auto space-y-6">
		<!-- Header Banner (Hidden when printing SKL) -->
		<div
			class="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm print:hidden"
		>
			<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
				<div class="flex items-start gap-3.5">
					<div
						class="w-11 h-11 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0"
					>
						<GraduationCap class="w-6 h-6" />
					</div>
					<div>
						<span
							class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 mb-1.5"
						>
							{data.portal.period?.schoolName || tenantName}
						</span>
						<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
							{data.portal.period?.title || t.portalTitle}
						</h1>
						<p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
							{t.portalSubtitle}
						</p>
					</div>
				</div>

				{#if data.portal.period}
					<div class="text-right shrink-0">
						<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
							{t.academicYearLabel}
						</span>
						<p class="text-sm font-bold font-mono text-indigo-600 dark:text-indigo-400">
							{data.portal.period.academicYear}
						</p>
					</div>
				{/if}
			</div>
		</div>

		{#if !data.portal.period}
			<!-- No Active Period -->
			<div
				class="p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3"
			>
				<Calendar class="w-10 h-10 text-slate-400 dark:text-slate-500 mx-auto" />
				<h2 class="text-sm font-semibold text-slate-900 dark:text-white">{t.noPeriodTitle}</h2>
				<p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
					{t.noPeriodDesc}
				</p>
			</div>
		{:else if !data.portal.period.isPublished}
			<!-- Unpublished State -->
			<div
				class="p-10 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-white dark:bg-slate-900 text-center space-y-3"
			>
				<Clock class="w-10 h-10 text-amber-500 mx-auto" />
				<h2 class="text-sm font-semibold text-slate-900 dark:text-white">{t.unpublishedTitle}</h2>
				<p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
					{t.unpublishedDesc}
				</p>
			</div>
		{:else if !canOpenLookup}
			<!-- Live Countdown Timer -->
			<div
				class="p-8 rounded-2xl border border-indigo-200 dark:border-indigo-900/50 bg-white dark:bg-slate-900 shadow-sm text-center space-y-5"
			>
				<div class="space-y-1.5">
					<span
						class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
					>
						<Clock class="w-3.5 h-3.5" />
						{t.countdownBadge}
					</span>
					<h2 class="text-base font-bold text-slate-900 dark:text-white">{t.countdownHeading}</h2>
					<p class="text-xs text-slate-500 dark:text-slate-400">
						{new Date(data.portal.period.releaseAt).toLocaleString('id-ID', {
							dateStyle: 'full',
							timeStyle: 'short'
						})}
					</p>
				</div>

				<div class="grid grid-cols-4 gap-3 max-w-md mx-auto">
					<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
						<p class="text-2xl font-bold font-mono text-slate-900 dark:text-white">
							{String(countdown.days).padStart(2, '0')}
						</p>
						<p class="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
							{t.days}
						</p>
					</div>
					<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
						<p class="text-2xl font-bold font-mono text-slate-900 dark:text-white">
							{String(countdown.hours).padStart(2, '0')}
						</p>
						<p class="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
							{t.hours}
						</p>
					</div>
					<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
						<p class="text-2xl font-bold font-mono text-slate-900 dark:text-white">
							{String(countdown.minutes).padStart(2, '0')}
						</p>
						<p class="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
							{t.minutes}
						</p>
					</div>
					<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
						<p class="text-2xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
							{String(countdown.seconds).padStart(2, '0')}
						</p>
						<p class="text-[11px] font-medium uppercase text-slate-500 dark:text-slate-400">
							{t.seconds}
						</p>
					</div>
				</div>

				{#if data.portal.period.announcementNote}
					<p class="text-xs text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
						{data.portal.period.announcementNote}
					</p>
				{/if}
			</div>
		{:else}
			<!-- Lookup Form (Hidden when printing SKL) -->
			<form
				method="POST"
				action="?/lookup"
				use:enhance={() => {
					isSearching = true;
					return async ({ update }) => {
						isSearching = false;
						await update();
					};
				}}
				class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4 print:hidden"
			>
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label
							for="grad-nisn"
							class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
						>
							{t.nisn} *
						</label>
						<input
							id="grad-nisn"
							name="nisn"
							type="text"
							required
							bind:value={nisnInput}
							placeholder="0081234567"
							class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
						/>
					</div>

					<div>
						<label
							for="grad-birthdate"
							class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
						>
							{t.birthDate} *
						</label>
						<input
							id="grad-birthdate"
							name="birthDate"
							type="date"
							required
							bind:value={birthDateInput}
							class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
						/>
					</div>
				</div>

				{#if form?.error}
					<div class="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
						<CircleAlert class="w-3.5 h-3.5" />
						<span>{form.error}</span>
					</div>
				{/if}

				<div class="flex justify-end">
					<button
						type="submit"
						disabled={isSearching}
						class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer disabled:opacity-50"
					>
						<Search class="w-3.5 h-3.5" />
						{isSearching ? t.searching : t.checkResultBtn}
					</button>
				</div>
			</form>

			<!-- Lookup Result -->
			{#if form?.searched}
				{#if !form.found || !form.student || !form.period}
					<div
						class="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-2"
					>
						<CircleAlert class="w-8 h-8 text-amber-500 mx-auto" />
						<h2 class="text-sm font-semibold text-slate-900 dark:text-white">{t.notFoundTitle}</h2>
						<p class="text-xs text-slate-500 dark:text-slate-400">{t.notFoundDesc}</p>
					</div>
				{:else}
					{@const student = form.student}
					{@const period = form.period}
					<!-- Result Decision Banner -->
					<div class="p-4 rounded-2xl border text-xs flex items-start gap-3 print:hidden {statusBannerClass(student.status)}">
						{#if student.status === 'passed'}
							<CircleCheck class="w-5 h-5 shrink-0 mt-0.5" />
						{:else if student.status === 'conditional'}
							<TriangleAlert class="w-5 h-5 shrink-0 mt-0.5" />
						{:else}
							<CircleAlert class="w-5 h-5 shrink-0 mt-0.5" />
						{/if}
						<div class="flex-1">
							<p class="font-bold text-sm">{statusLabel(student.status)}</p>
							<p class="mt-0.5">
								{#if student.status === 'passed'}
									{t.passedMessage}
								{:else if student.status === 'conditional'}
									{t.conditionalMessage}
								{:else if student.status === 'failed'}
									{t.failedMessage}
								{:else}
									{t.pendingMessage}
								{/if}
							</p>
						</div>
						{#if student.status === 'passed' || student.status === 'conditional'}
							<button
								type="button"
								onclick={printSkl}
								class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
							>
								<Printer class="w-3.5 h-3.5" />
								{t.printSklBtn}
							</button>
						{/if}
					</div>

					<!-- Digital SKL Printable Document -->
					<div
						class="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-6 print:border-0 print:shadow-none print:p-2"
					>
						<!-- Letterhead -->
						<div class="text-center border-b-2 border-slate-800 dark:border-slate-700 pb-4 space-y-1">
							<h2 class="text-base font-bold uppercase tracking-wide text-slate-900 dark:text-white">
								{period.schoolName || tenantName}
							</h2>
							{#if period.schoolAddress}
								<p class="text-[11px] text-slate-600 dark:text-slate-400">
									{period.schoolAddress}
								</p>
							{/if}
						</div>

						<!-- Document Title & Number -->
						<div class="text-center space-y-1">
							<h3 class="text-sm font-bold uppercase underline tracking-wider text-slate-900 dark:text-white">
								{t.sklHeading}
							</h3>
							<p class="text-xs font-mono text-slate-600 dark:text-slate-400">
								{t.sklNumberLabel}: {student.sklNumber || `${period.letterNumberPrefix || 'SKL'}/${student.nisn}`}
							</p>
						</div>

						<!-- Student Identity -->
						<div class="space-y-3 text-xs text-slate-700 dark:text-slate-200">
							<p>{t.sklIntroText} <strong>{period.academicYear}</strong>:</p>
							<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30">
								<div>
									<span class="text-slate-500 dark:text-slate-400">{t.fullName}</span>
									<p class="font-bold text-slate-900 dark:text-white">{student.fullName}</p>
								</div>
								<div>
									<span class="text-slate-500 dark:text-slate-400">{t.nisn}</span>
									<p class="font-mono font-semibold text-slate-900 dark:text-white">{student.nisn}</p>
								</div>
								<div>
									<span class="text-slate-500 dark:text-slate-400">{t.birthInfo}</span>
									<p class="font-medium text-slate-900 dark:text-white">
										{student.birthPlace ? `${student.birthPlace}, ` : ''}{student.birthDate}
									</p>
								</div>
								<div>
									<span class="text-slate-500 dark:text-slate-400">{t.classMajorLabel}</span>
									<p class="font-medium text-slate-900 dark:text-white">
										{student.className || '-'} {student.major ? `(${student.major})` : ''}
									</p>
								</div>
								{#if student.examNumber}
									<div>
										<span class="text-slate-500 dark:text-slate-400">{t.examNumberLabel}</span>
										<p class="font-mono font-medium text-slate-900 dark:text-white">{student.examNumber}</p>
									</div>
								{/if}
								{#if student.parentName}
									<div>
										<span class="text-slate-500 dark:text-slate-400">{t.parentNameLabel}</span>
										<p class="font-medium text-slate-900 dark:text-white">{student.parentName}</p>
									</div>
								{/if}
							</div>
						</div>

						<!-- Status Box -->
						<div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-center space-y-1">
							<p class="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
								{t.decisionBoxLabel}
							</p>
							<span class="inline-block px-4 py-1 rounded-full text-sm font-bold {statusBadgeClass(student.status)}">
								{statusLabel(student.status)}
							</span>
							{#if student.averageScore !== null && student.averageScore !== undefined}
								<p class="text-xs text-slate-600 dark:text-slate-300 pt-1">
									{t.averageScoreLabel}: <strong class="font-mono">{student.averageScore}</strong>
								</p>
							{/if}
						</div>

						<!-- Optional Grades Table -->
						{#if student.scoresJson && student.scoresJson.length > 0}
							<div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
								<table class="w-full text-left border-collapse text-xs">
									<thead>
										<tr class="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
											<th class="w-12 text-center py-2 px-3 font-semibold text-slate-500 dark:text-slate-400">No</th>
											<th class="py-2 px-3 font-semibold text-slate-500 dark:text-slate-400">{t.subjectLabel}</th>
											<th class="py-2 px-3 text-right font-semibold text-slate-500 dark:text-slate-400">{t.scoreLabel}</th>
										</tr>
									</thead>
									<tbody class="divide-y divide-slate-200 dark:divide-slate-800">
										{#each student.scoresJson as row, i (row.subject + i)}
											<tr>
												<td class="w-12 text-center py-2 px-3 text-slate-500 dark:text-slate-400">{i + 1}</td>
												<td class="py-2 px-3 text-slate-800 dark:text-slate-200">{row.subject}</td>
												<td class="py-2 px-3 text-right font-mono font-semibold text-slate-900 dark:text-white">{row.score}</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/if}

						{#if student.notes}
							<p class="text-xs text-slate-600 dark:text-slate-400">
								<strong>{t.notesLabel}:</strong> {student.notes}
							</p>
						{/if}

						<!-- Footer QR Verification + Principal Signature -->
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800 items-end">
							<div class="flex items-center gap-3">
								{#if form.qrDataUrl}
									<img
										src={form.qrDataUrl}
										alt="QR Verifikasi SKL"
										class="w-24 h-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1"
									/>
								{/if}
								<div class="text-[11px] space-y-1">
									<div class="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
										<ShieldCheck class="w-3.5 h-3.5" />
										<span>{t.qrAuthTitle}</span>
									</div>
									<p class="font-mono text-slate-700 dark:text-slate-300">{student.verificationCode}</p>
									<a
										href={`/kelulusan/verifikasi/${encodeURIComponent(student.verificationCode)}`}
										class="text-indigo-600 dark:text-indigo-400 hover:underline block print:hidden"
									>
										{t.verifyOnlineLink}
									</a>
								</div>
							</div>

							<div class="text-xs sm:text-right space-y-10">
								<div>
									<p class="text-slate-600 dark:text-slate-400">
										{period.issueCity || 'Indonesia'}, {period.issueDate || ''}
									</p>
									<p class="font-medium text-slate-800 dark:text-slate-200">{t.principalTitle}</p>
								</div>
								<div>
									<p class="font-bold underline text-slate-900 dark:text-white">
										{period.principalName || '.........................'}
									</p>
									{#if period.principalNip}
										<p class="text-[11px] font-mono text-slate-500 dark:text-slate-400">
											NIP/NBM: {period.principalNip}
										</p>
									{/if}
								</div>
							</div>
						</div>
					</div>
				{/if}
			{/if}
		{/if}
	</div>
</div>
