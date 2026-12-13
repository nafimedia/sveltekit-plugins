<script lang="ts">
	import type { PageData, ActionData } from './$types';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { i18n } from '$lib/stores/i18n.svelte';
	import {
		GraduationCap,
		Search,
		ArrowLeft,
		CircleCheck,
		Clock,
		CircleAlert,
		Printer,
		FileText
	} from '@lucide/svelte';

	interface Props {
		data: PageData;
		form: ActionData;
	}

	let { data, form }: Props = $props();

	const t = $derived(i18n.t.ppdb);
	const tenantName = $derived(
		(page.data as { tenant?: { name?: string } })?.tenant?.name || 'Portal Sekolah'
	);

	let regInput = $state('');
	let nisnInput = $state('');
	let isSearching = $state(false);

	$effect.pre(() => {
		if (!regInput && (form?.registrationNumber || data.initialReg)) {
			regInput = String(form?.registrationNumber || data.initialReg || '');
		}
		if (!nisnInput && (form?.nisn || data.initialNisn)) {
			nisnInput = String(form?.nisn || data.initialNisn || '');
		}
	});

	const lookupState = $derived.by(() => {
		if (form?.searched !== undefined) {
			return {
				searched: true,
				found: Boolean(form.found),
				applicant: form.applicant
			};
		}
		if (data.initialResult) {
			return {
				searched: true,
				found: Boolean(data.initialResult.found),
				applicant: data.initialResult.applicant || null
			};
		}
		return { searched: false, found: false, applicant: null };
	});

	function statusBadgeClass(status: string): string {
		if (status === 'accepted') {
			return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
		}
		if (status === 'verified') {
			return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400';
		}
		if (status === 'waitlisted') {
			return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
		}
		if (status === 'rejected') {
			return 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
		}
		return 'bg-slate-500/10 text-slate-600 dark:text-slate-300';
	}

	function docBadgeClass(status: string): string {
		if (status === 'valid') return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
		if (status === 'invalid') return 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
		return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
	}

	function statusLabel(status: string): string {
		const map = t.statuses as Record<string, string>;
		return map[status] || status;
	}

	function docStatusLabel(status: string): string {
		const map = t.docStatuses as Record<string, string>;
		return map[status] || status;
	}

	function docTypeLabel(docType: string): string {
		const map = t.docTypes as Record<string, string>;
		return map[docType] || docType;
	}

	function printResult() {
		if (typeof window !== 'undefined') {
			window.print();
		}
	}
</script>

<svelte:head>
	<title>{t.statusPageTitle} — {tenantName}</title>
</svelte:head>

<div class="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4 sm:px-6 lg:px-8">
	<div class="max-w-3xl mx-auto space-y-6">
		<!-- Header -->
		<div
			class="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm print:hidden"
		>
			<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
				<div class="flex items-start gap-3">
					<div
						class="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0"
					>
						<GraduationCap class="w-5 h-5" />
					</div>
					<div>
						<span class="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
							{tenantName}
						</span>
						<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
							{t.statusPageTitle}
						</h1>
						<p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
							{t.statusPageSubtitle}
						</p>
					</div>
				</div>

				<a
					href="/ppdb"
					class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors shrink-0"
				>
					<ArrowLeft class="w-3.5 h-3.5" />
					{t.backToForm}
				</a>
			</div>
		</div>

		<!-- Lookup Form -->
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
						for="lookup-reg"
						class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
					>
						{t.registrationNumber}
					</label>
					<input
						id="lookup-reg"
						name="registrationNumber"
						type="text"
						required
						bind:value={regInput}
						placeholder="PPDB-2026-0001"
						class="w-full py-1.5 px-3 text-xs font-mono uppercase rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
					/>
				</div>

				<div>
					<label
						for="lookup-nisn"
						class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
					>
						{t.nisn}
					</label>
					<input
						id="lookup-nisn"
						name="nisn"
						type="text"
						required
						bind:value={nisnInput}
						placeholder="0012345678"
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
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

		<!-- Result -->
		{#if lookupState.searched}
			{#if !lookupState.found || !lookupState.applicant}
				<div
					class="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-2"
				>
					<CircleAlert class="w-8 h-8 text-amber-500 mx-auto" />
					<h2 class="text-sm font-semibold text-slate-900 dark:text-white">{t.notFoundTitle}</h2>
					<p class="text-xs text-slate-500 dark:text-slate-400">{t.notFoundDesc}</p>
				</div>
			{:else}
				{@const app = lookupState.applicant}
				<div
					class="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-5"
				>
					<div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
						<div>
							<p class="text-[11px] font-mono text-slate-500 dark:text-slate-400">
								{app.registrationNumber}
							</p>
							<h2 class="text-base font-bold text-slate-900 dark:text-white mt-0.5">
								{app.fullName}
							</h2>
							<p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
								{app.waveName} ({app.academicYear}) • {app.track} — {app.program}
							</p>
						</div>

						<span
							class="px-2.5 py-1 rounded-full text-xs font-semibold {statusBadgeClass(app.displayStatus)}"
						>
							{statusLabel(app.displayStatus)}
						</span>
					</div>

					{#if !app.announcementOpen}
						<div
							class="p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 text-xs flex items-center gap-2.5"
						>
							<Clock class="w-4 h-4 shrink-0" />
							<span>{t.announcementPendingNotice}</span>
						</div>
					{:else if app.displayStatus === 'accepted'}
						<div
							class="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2.5"
						>
							<CircleCheck class="w-4 h-4 shrink-0" />
							<span>{t.acceptedCongratulation}</span>
						</div>
					{/if}

					{#if app.reviewerNotes}
						<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs">
							<span class="font-semibold text-slate-700 dark:text-slate-300">{t.committeeNotes}:</span>
							<p class="text-slate-600 dark:text-slate-400 mt-1">{app.reviewerNotes}</p>
						</div>
					{/if}

					<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
						<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
							<span class="text-slate-500 dark:text-slate-400">{t.nisn}</span>
							<p class="font-semibold font-mono text-slate-900 dark:text-white mt-0.5">{app.nisn}</p>
						</div>
						<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
							<span class="text-slate-500 dark:text-slate-400">{t.originSchool}</span>
							<p class="font-semibold text-slate-900 dark:text-white mt-0.5">
								{app.originSchool || '-'}
							</p>
						</div>
						<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
							<span class="text-slate-500 dark:text-slate-400">{t.gender}</span>
							<p class="font-semibold text-slate-900 dark:text-white mt-0.5">
								{app.gender === 'P' ? t.genderFemale : t.genderMale}
							</p>
						</div>
					</div>

					<!-- Document Checklist -->
					<div class="space-y-2">
						<h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
							{t.documentChecklist}
						</h3>
						{#if !app.documents || app.documents.length === 0}
							<p class="text-xs text-slate-500 dark:text-slate-400">{t.noDocumentsUploaded}</p>
						{:else}
							<div class="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
								{#each app.documents as doc (doc.id)}
									<div class="p-3 flex items-center justify-between gap-3 text-xs">
										<div class="flex items-center gap-2 min-w-0">
											<FileText class="w-4 h-4 text-slate-400 shrink-0" />
											<div class="min-w-0">
												<p class="font-medium text-slate-800 dark:text-slate-200 truncate">
													{docTypeLabel(doc.docType)} — {doc.fileName}
												</p>
												{#if doc.notes}
													<p class="text-[11px] text-slate-500 dark:text-slate-400">{doc.notes}</p>
												{/if}
											</div>
										</div>
										<span class="px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 {docBadgeClass(doc.verificationStatus)}">
											{docStatusLabel(doc.verificationStatus)}
										</span>
									</div>
								{/each}
							</div>
						{/if}
					</div>

					<div class="flex justify-end pt-2 print:hidden">
						<button
							type="button"
							onclick={printResult}
							class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
						>
							<Printer class="w-3.5 h-3.5" />
							{t.printResult}
						</button>
					</div>
				</div>
			{/if}
		{/if}
	</div>
</div>
