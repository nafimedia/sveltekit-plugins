<script lang="ts">
	import type { PageData, ActionData } from './$types';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import type { PpdbDocType, UploadedPpdbDocInput } from '$lib/server/services/ppdb.service';
	import {
		GraduationCap,
		Calendar,
		Users,
		Check,
		CircleCheck,
		CircleAlert,
		Upload,
		Trash,
		FileText,
		Printer,
		Search,
		ArrowRight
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

	const openWaves = $derived(
		(data.waves || []).filter((w) => w.isWithinSchedule && w.remainingQuota > 0)
	);

	let selectedWaveId = $state('');
	let selectedTrack = $state('');
	let selectedProgram = $state('');

	$effect.pre(() => {
		const list = openWaves.length > 0 ? openWaves : data.waves || [];
		if (list.length > 0 && !list.some((w) => w.id === selectedWaveId)) {
			selectedWaveId = list[0].id;
		}
	});

	const activeWave = $derived(
		(data.waves || []).find((w) => w.id === selectedWaveId) || data.waves?.[0] || null
	);

	$effect.pre(() => {
		if (activeWave) {
			const tracks = activeWave.tracksJson || [];
			const programs = activeWave.programsJson || [];
			if (tracks.length > 0 && !tracks.includes(selectedTrack)) {
				selectedTrack = tracks[0];
			}
			if (programs.length > 0 && !programs.includes(selectedProgram)) {
				selectedProgram = programs[0];
			}
		}
	});

	let uploadedDocs = $state<Record<string, UploadedPpdbDocInput>>({});
	let uploadingDocType = $state<PpdbDocType | null>(null);
	let isSubmitting = $state(false);

	const docSlots: Array<{ key: PpdbDocType; labelKey: keyof typeof t.docTypes; requiredHint: boolean }> = [
		{ key: 'kk', labelKey: 'kk', requiredHint: true },
		{ key: 'akta', labelKey: 'akta', requiredHint: true },
		{ key: 'rapor', labelKey: 'rapor', requiredHint: true },
		{ key: 'foto', labelKey: 'foto', requiredHint: true },
		{ key: 'ijazah', labelKey: 'ijazah', requiredHint: false },
		{ key: 'sertifikat', labelKey: 'sertifikat', requiredHint: false }
	];

	const documentsPayload = $derived(JSON.stringify(Object.values(uploadedDocs)));

	async function handleFileSelect(docType: PpdbDocType, event: Event) {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		uploadingDocType = docType;
		try {
			const fd = new FormData();
			fd.append('docType', docType);
			fd.append('file', file);

			const res = await fetch('/api/v1/ppdb/upload', {
				method: 'POST',
				body: fd
			});
			const payload = await res.json();
			if (!res.ok || !payload.success) {
				toast.error(payload.error || t.uploadFailed);
			} else if (payload.file) {
				uploadedDocs = {
					...uploadedDocs,
					[docType]: payload.file
				};
				toast.success(t.uploadSuccess);
			}
		} catch {
			toast.error(t.uploadFailed);
		} finally {
			uploadingDocType = null;
			input.value = '';
		}
	}

	function removeUploadedDoc(docType: PpdbDocType) {
		const next = { ...uploadedDocs };
		delete next[docType];
		uploadedDocs = next;
	}

	function printReceipt() {
		if (typeof window !== 'undefined') {
			window.print();
		}
	}
</script>

<svelte:head>
	<title>{t.portalTitle} — {tenantName}</title>
</svelte:head>

<div class="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4 sm:px-6 lg:px-8">
	<div class="max-w-5xl mx-auto space-y-6">
		<!-- Header Banner -->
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
							class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 mb-1.5"
						>
							{tenantName}
						</span>
						<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
							{t.portalTitle}
						</h1>
						<p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
							{t.portalSubtitle}
						</p>
					</div>
				</div>

				<a
					href="/ppdb/cek-status"
					class="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors shrink-0"
				>
					<Search class="w-3.5 h-3.5" />
					{t.checkStatusBtn}
				</a>
			</div>
		</div>

		{#if form?.receipt}
			<!-- Printable Registration Receipt -->
			<div
				class="p-6 sm:p-8 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-slate-900 shadow-sm space-y-6"
			>
				<div class="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
					<div class="flex items-start gap-3">
						<div
							class="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0"
						>
							<CircleCheck class="w-5 h-5" />
						</div>
						<div>
							<h2 class="text-base font-bold text-slate-900 dark:text-white">
								{t.receiptTitle}
							</h2>
							<p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
								{t.receiptSubtitle}
							</p>
						</div>
					</div>
					<span
						class="px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
					>
						{tenantName}
					</span>
				</div>

				<div
					class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-center"
				>
					<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
						{t.registrationNumber}
					</p>
					<p class="text-2xl font-bold font-mono tracking-wider text-indigo-600 dark:text-indigo-400 mt-1">
						{form.receipt.registrationNumber}
					</p>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
					<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
						<span class="text-slate-500 dark:text-slate-400">{t.fullName}</span>
						<p class="font-semibold text-slate-900 dark:text-white mt-0.5">{form.receipt.fullName}</p>
					</div>
					<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
						<span class="text-slate-500 dark:text-slate-400">{t.nisn}</span>
						<p class="font-semibold font-mono text-slate-900 dark:text-white mt-0.5">
							{form.receipt.nisn}
						</p>
					</div>
					<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
						<span class="text-slate-500 dark:text-slate-400">{t.waveLabel}</span>
						<p class="font-semibold text-slate-900 dark:text-white mt-0.5">
							{form.receipt.waveName} ({form.receipt.academicYear})
						</p>
					</div>
					<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
						<span class="text-slate-500 dark:text-slate-400">{t.trackProgram}</span>
						<p class="font-semibold text-slate-900 dark:text-white mt-0.5">
							{form.receipt.track} — {form.receipt.program}
						</p>
					</div>
				</div>

				<div class="flex flex-wrap items-center justify-between gap-3 pt-2 print:hidden">
					<button
						type="button"
						onclick={printReceipt}
						class="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
					>
						<Printer class="w-3.5 h-3.5" />
						{t.printReceipt}
					</button>

					<a
						href={`/ppdb/cek-status?reg=${encodeURIComponent(form.receipt.registrationNumber)}&nisn=${encodeURIComponent(form.receipt.nisn)}`}
						class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors"
					>
						{t.goToStatusCheck}
						<ArrowRight class="w-3.5 h-3.5" />
					</a>
				</div>
			</div>
		{:else if !data.waves || data.waves.length === 0}
			<!-- Explicit Empty State -->
			<div
				class="p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3"
			>
				<div
					class="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto"
				>
					<Calendar class="w-6 h-6" />
				</div>
				<h2 class="text-sm font-semibold text-slate-900 dark:text-white">{t.noWavesOpenTitle}</h2>
				<p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
					{t.noWavesOpenDesc}
				</p>
				<div class="pt-2">
					<a
						href="/ppdb/cek-status"
						class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors"
					>
						<Search class="w-3.5 h-3.5" />
						{t.checkStatusBtn}
					</a>
				</div>
			</div>
		{:else}
			<!-- Active Waves Cards -->
			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 print:hidden">
				{#each data.waves as wave (wave.id)}
					{@const isSelected = selectedWaveId === wave.id}
					{@const canRegister = wave.isWithinSchedule && wave.remainingQuota > 0}
					<button
						type="button"
						onclick={() => (selectedWaveId = wave.id)}
						class="text-left p-4 rounded-2xl border transition-all cursor-pointer {isSelected
							? 'border-indigo-500 bg-white dark:bg-slate-900 ring-2 ring-indigo-500/20 shadow-sm'
							: 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'}"
					>
						<div class="flex items-start justify-between gap-2">
							<div>
								<span
									class="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400"
								>
									{wave.academicYear}
								</span>
								<h3 class="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
									{wave.name}
								</h3>
							</div>
							{#if canRegister}
								<span
									class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
								>
									{t.waveOpen}
								</span>
							{:else if wave.remainingQuota <= 0}
								<span
									class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-500/10 text-rose-600 dark:text-rose-400"
								>
									{t.quotaFull}
								</span>
							{:else}
								<span
									class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400"
								>
									{t.outsideSchedule}
								</span>
							{/if}
						</div>

						<div class="mt-3 space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
							<div class="flex items-center gap-1.5">
								<Calendar class="w-3.5 h-3.5" />
								<span>{wave.startDate} — {wave.endDate}</span>
							</div>
							<div class="flex items-center gap-1.5">
								<Users class="w-3.5 h-3.5" />
								<span>
									{t.remainingQuotaLabel}: <strong class="text-slate-800 dark:text-slate-200">{wave.remainingQuota}</strong> / {wave.quota}
								</span>
							</div>
						</div>
					</button>
				{/each}
			</div>

			{#if form?.error}
				<div
					class="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2.5"
				>
					<CircleAlert class="w-4 h-4 shrink-0" />
					<span>{form.error}</span>
				</div>
			{/if}

			<!-- Registration Form -->
			{#if activeWave}
				{@const waveClosed = !activeWave.isWithinSchedule || activeWave.remainingQuota <= 0}
				<form
					method="POST"
					action="?/register"
					use:enhance={() => {
						isSubmitting = true;
						return async ({ update }) => {
							isSubmitting = false;
							await update();
						};
					}}
					class="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-6 print:hidden"
				>
					<input type="hidden" name="waveId" value={activeWave.id} />
					<input type="hidden" name="documentsJson" value={documentsPayload} />

					{#if waveClosed}
						<div
							class="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2"
						>
							<CircleAlert class="w-4 h-4 shrink-0" />
							<span>{t.selectedWaveClosedNotice}</span>
						</div>
					{/if}

					<!-- Step 1: Jalur & Program -->
					<div class="space-y-3">
						<h2 class="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
							1. {t.sectionTrackProgram}
						</h2>
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div>
								<label
									for="ppdb-track"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.trackLabel} *
								</label>
								<select
									id="ppdb-track"
									name="track"
									bind:value={selectedTrack}
									required
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								>
									{#each activeWave.tracksJson || [] as tr (tr)}
										<option value={tr}>{tr}</option>
									{/each}
								</select>
							</div>
							<div>
								<label
									for="ppdb-program"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.programLabel} *
								</label>
								<select
									id="ppdb-program"
									name="program"
									bind:value={selectedProgram}
									required
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								>
									{#each activeWave.programsJson || [] as prog (prog)}
										<option value={prog}>{prog}</option>
									{/each}
								</select>
							</div>
						</div>
					</div>

					<!-- Step 2: Biodata Calon Siswa -->
					<div class="space-y-3">
						<h2 class="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
							2. {t.sectionBiodata}
						</h2>
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div>
								<label
									for="ppdb-fullname"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.fullName} *
								</label>
								<input
									id="ppdb-fullname"
									name="fullName"
									type="text"
									required
									placeholder={t.fullNamePlaceholder}
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>

							<div>
								<label
									for="ppdb-nisn"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.nisn} *
								</label>
								<input
									id="ppdb-nisn"
									name="nisn"
									type="text"
									required
									placeholder="0012345678"
									class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>

							<div>
								<label
									for="ppdb-nik"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.nik}
								</label>
								<input
									id="ppdb-nik"
									name="nik"
									type="text"
									placeholder="3302..."
									class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>

							<div>
								<label
									for="ppdb-gender"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.gender} *
								</label>
								<select
									id="ppdb-gender"
									name="gender"
									required
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								>
									<option value="L">{t.genderMale}</option>
									<option value="P">{t.genderFemale}</option>
								</select>
							</div>

							<div>
								<label
									for="ppdb-birthplace"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.birthPlace}
								</label>
								<input
									id="ppdb-birthplace"
									name="birthPlace"
									type="text"
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>

							<div>
								<label
									for="ppdb-birthdate"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.birthDate}
								</label>
								<input
									id="ppdb-birthdate"
									name="birthDate"
									type="date"
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>

							<div>
								<label
									for="ppdb-originschool"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.originSchool}
								</label>
								<input
									id="ppdb-originschool"
									name="originSchool"
									type="text"
									placeholder={t.originSchoolPlaceholder}
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>

							<div>
								<label
									for="ppdb-avgscore"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.averageScore}
								</label>
								<input
									id="ppdb-avgscore"
									name="averageScore"
									type="number"
									step="0.01"
									min="0"
									max="100"
									placeholder="85.50"
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>
						</div>
					</div>

					<!-- Step 3: Data Orang Tua & Alamat -->
					<div class="space-y-3">
						<h2 class="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
							3. {t.sectionParentContact}
						</h2>
						<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
							<div>
								<label
									for="ppdb-parentname"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.parentName} *
								</label>
								<input
									id="ppdb-parentname"
									name="parentName"
									type="text"
									required
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>

							<div>
								<label
									for="ppdb-parentphone"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.parentPhone} *
								</label>
								<input
									id="ppdb-parentphone"
									name="parentPhone"
									type="tel"
									required
									placeholder="0812xxxxxxxx"
									class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>

							<div>
								<label
									for="ppdb-email"
									class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
								>
									{t.email}
								</label>
								<input
									id="ppdb-email"
									name="email"
									type="email"
									placeholder="email@contoh.sch.id"
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>
						</div>

						<div>
							<label
								for="ppdb-address"
								class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
							>
								{t.address} *
							</label>
							<textarea
								id="ppdb-address"
								name="address"
								rows="2"
								required
								placeholder={t.addressPlaceholder}
								class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
							></textarea>
						</div>
					</div>

					<!-- Step 4: Unggah Berkas -->
					<div class="space-y-3">
						<div>
							<h2 class="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
								4. {t.sectionDocuments}
							</h2>
							<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
								{t.documentsHint}
							</p>
						</div>

						<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
							{#each docSlots as slot (slot.key)}
								{@const uploaded = uploadedDocs[slot.key]}
								{@const isUploading = uploadingDocType === slot.key}
								<div
									class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col justify-between gap-2"
								>
									<div class="flex items-start justify-between gap-2">
										<div class="min-w-0">
											<p class="text-xs font-semibold text-slate-800 dark:text-slate-200">
												{t.docTypes[slot.labelKey]}
											</p>
											<p class="text-[11px] text-slate-500 dark:text-slate-400">
												{slot.requiredHint ? t.recommendedDoc : t.optionalDoc}
											</p>
										</div>
										{#if uploaded}
											<span
												class="px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 shrink-0"
											>
												<Check class="w-3 h-3" />
												OK
											</span>
										{/if}
									</div>

									{#if uploaded}
										<div class="flex items-center justify-between gap-2 pt-1">
											<a
												href={uploaded.fileUrl}
												target="_blank"
												rel="noopener noreferrer"
												class="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline truncate"
											>
												<FileText class="w-3 h-3 shrink-0" />
												<span class="truncate">{uploaded.fileName}</span>
											</a>
											<button
												type="button"
												onclick={() => removeUploadedDoc(slot.key)}
												aria-label={t.removeFile}
												class="p-1 rounded hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 cursor-pointer shrink-0"
											>
												<Trash class="w-3.5 h-3.5" />
											</button>
										</div>
									{:else}
										<label
											class="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer transition-colors"
										>
											<Upload class="w-3.5 h-3.5" />
											{isUploading ? t.uploading : t.chooseFile}
											<input
												type="file"
												accept=".pdf,image/jpeg,image/png,image/webp"
												class="sr-only"
												disabled={isUploading}
												onchange={(e) => handleFileSelect(slot.key, e)}
											/>
										</label>
									{/if}
								</div>
							{/each}
						</div>
					</div>

					<div class="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
						<button
							type="submit"
							disabled={isSubmitting || waveClosed}
							class="px-5 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer disabled:opacity-50"
						>
							{isSubmitting ? t.submitting : t.submitRegistration}
						</button>
					</div>
				</form>
			{/if}
		{/if}
	</div>
</div>
