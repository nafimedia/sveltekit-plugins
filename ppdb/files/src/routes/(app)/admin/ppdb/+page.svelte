<script lang="ts">
	import type { PageData } from './$types';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import TablePagination from '$lib/components/ui/TablePagination.svelte';
	import type { ApplicantWithRelations, WaveWithStats } from '$lib/server/services/ppdb.service';
	import {
		GraduationCap,
		Users,
		Clock,
		CircleCheck,
		Award,
		Search,
		Download,
		ExternalLink,
		Eye,
		Trash,
		Plus,
		PenLine,
		Calendar,
		FileText,
		X,
		Globe,
		Check,
		CircleAlert,
		MessageCircle
	} from '@lucide/svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const t = $derived(i18n.t.ppdb);
	const common = $derived(i18n.t.common);

	const activeTab = $derived(page.url.searchParams.get('tab') === 'waves' ? 'waves' : 'applicants');
	const publicPortalHref = '/ppdb';
	const publicStatusHref = '/ppdb/cek-status';
	const currentOrigin = $derived(page.url.origin);
	const tenantName = $derived(
		(page.data as { tenant?: { name?: string } })?.tenant?.name || 'Panitia PPDB'
	);
	const isPpdbHomeEnabled = $derived(data.portalConfig?.landingPath === '/ppdb');
	const mappedSubdomains = $derived(data.portalConfig?.ppdbSubdomains || []);
	let newSubdomainInput = $state('');

	// Filter state
	let searchQuery = $state('');
	let filterWaveId = $state('all');
	let filterStatus = $state('all');
	let filterTrack = $state('all');

	$effect.pre(() => {
		searchQuery = data.filters.search || '';
		filterWaveId = data.filters.waveId || 'all';
		filterStatus = data.filters.status || 'all';
		filterTrack = data.filters.track || 'all';
	});

	// Applicant Detail Modal state
	let selectedApplicantId = $state<string | null>(null);
	const detailApplicant = $derived<ApplicantWithRelations | null>(
		selectedApplicantId
			? data.applicants.find((a) => a.id === selectedApplicantId) || null
			: null
	);
	let modalStatus = $state('submitted');
	let modalReviewerNotes = $state('');
	let isSavingApplicant = $state(false);
	let deleteApplicantTarget = $state<ApplicantWithRelations | null>(null);

	function openApplicantModal(app: ApplicantWithRelations) {
		selectedApplicantId = app.id;
		modalStatus = app.status;
		modalReviewerNotes = app.reviewerNotes || '';
	}

	// Wave Modal state (Create / Edit)
	let waveModalOpen = $state(false);
	let editingWaveId = $state<string | null>(null);
	let waveName = $state('');
	let waveAcademicYear = $state('2026/2027');
	let waveTracks = $state('Zonasi, Prestasi, Afirmasi, Pindahan');
	let wavePrograms = $state('Reguler, Boarding / Asrama');
	let waveQuota = $state(120);
	let waveStartDate = $state(new Date().toISOString().slice(0, 10));
	let waveEndDate = $state(new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10));
	let waveIsActive = $state(true);
	let waveAnnouncementOpen = $state(false);
	let waveNotes = $state('');
	let isSavingWave = $state(false);
	let deleteWaveTarget = $state<WaveWithStats | null>(null);

	function openCreateWaveModal() {
		editingWaveId = null;
		waveName = '';
		waveAcademicYear = '2026/2027';
		waveTracks = 'Zonasi, Prestasi, Afirmasi, Pindahan';
		wavePrograms = 'Reguler, Boarding / Asrama';
		waveQuota = 120;
		waveStartDate = new Date().toISOString().slice(0, 10);
		waveEndDate = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
		waveIsActive = true;
		waveAnnouncementOpen = false;
		waveNotes = '';
		waveModalOpen = true;
	}

	function openEditWaveModal(wave: WaveWithStats) {
		editingWaveId = wave.id;
		waveName = wave.name;
		waveAcademicYear = wave.academicYear;
		waveTracks = (wave.tracksJson || []).join(', ');
		wavePrograms = (wave.programsJson || []).join(', ');
		waveQuota = wave.quota;
		waveStartDate = wave.startDate;
		waveEndDate = wave.endDate;
		waveIsActive = wave.isActive;
		waveAnnouncementOpen = wave.announcementOpen;
		waveNotes = wave.notes || '';
		waveModalOpen = true;
	}

	function buildQueryString(overrides: Record<string, string | number> = {}): string {
		const params = new URLSearchParams();
		const qSearch = overrides.search !== undefined ? String(overrides.search) : searchQuery.trim();
		const qWave = overrides.waveId !== undefined ? String(overrides.waveId) : filterWaveId;
		const qStatus = overrides.status !== undefined ? String(overrides.status) : filterStatus;
		const qTrack = overrides.track !== undefined ? String(overrides.track) : filterTrack;
		const qPage = overrides.page !== undefined ? Number(overrides.page) : data.pagination.page;
		const qLimit = overrides.limit !== undefined ? Number(overrides.limit) : data.pagination.limit;

		if (qSearch) params.set('search', qSearch);
		if (qWave && qWave !== 'all') params.set('waveId', qWave);
		if (qStatus && qStatus !== 'all') params.set('status', qStatus);
		if (qTrack && qTrack !== 'all') params.set('track', qTrack);
		if (qPage > 1) params.set('page', String(qPage));
		if (qLimit !== 20) params.set('limit', String(qLimit));

		const qs = params.toString();
		return qs ? `?${qs}` : '';
	}

	function applyFilters(e?: Event) {
		e?.preventDefault();
		goto(`/admin/ppdb${buildQueryString({ page: 1 })}`);
	}

	const exportHref = $derived(`/admin/ppdb/export${buildQueryString({ page: 1, limit: 20 })}`);

	function switchTab(tab: 'applicants' | 'waves') {
		goto(tab === 'waves' ? '/admin/ppdb?tab=waves' : '/admin/ppdb');
	}

	function statusBadgeClass(status: string): string {
		if (status === 'accepted') return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
		if (status === 'verified') return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400';
		if (status === 'waitlisted') return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
		if (status === 'rejected') return 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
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

	function normalizeWhatsAppPhone(raw: string): string {
		const digits = (raw || '').replace(/\D/g, '');
		if (!digits) return '';
		if (digits.startsWith('0')) return `62${digits.slice(1)}`;
		if (digits.startsWith('8')) return `62${digits}`;
		return digits;
	}

	function buildWhatsAppUrl(
		app: ApplicantWithRelations,
		overrideStatus?: string,
		overrideNotes?: string
	): string {
		const phone = normalizeWhatsAppPhone(app.parentPhone);
		if (phone.length < 8) return '';

		const status = overrideStatus || app.status;
		const notes = (overrideNotes !== undefined ? overrideNotes : app.reviewerNotes) || '';
		const statusUrl = `${currentOrigin}/ppdb/cek-status?reg=${encodeURIComponent(app.registrationNumber)}&nisn=${encodeURIComponent(app.nisn)}`;
		const isEn = i18n.locale === 'en';

		let statusMessage: string;
		if (isEn) {
			if (status === 'accepted') {
				statusMessage = `Congratulations! Applicant *${app.fullName}* has been *ACCEPTED* for *${app.waveName}* (${app.track} - ${app.program}). Please check re-enrollment instructions on our status portal.`;
			} else if (status === 'verified') {
				statusMessage = `Documents for applicant *${app.fullName}* have been *VERIFIED* by the committee for *${app.waveName}*. Please await the official selection announcement.`;
			} else if (status === 'waitlisted') {
				statusMessage = `Applicant *${app.fullName}* is currently placed on the *WAITLIST* for *${app.waveName}*.`;
			} else if (status === 'rejected') {
				statusMessage = `Thank you for registering at ${tenantName}. At this time, applicant *${app.fullName}* has not passed the selection for *${app.waveName}*.`;
			} else {
				statusMessage = `We have received the PPDB registration for *${app.fullName}* on *${app.waveName}*. Our committee is currently reviewing the submitted documents.`;
			}
		} else {
			if (status === 'accepted') {
				statusMessage = `Selamat! Calon peserta didik *${app.fullName}* dinyatakan *DITERIMA* pada seleksi *${app.waveName}* (${app.track} - ${app.program}). Silakan ikuti informasi daftar ulang sesuai arahan panitia.`;
			} else if (status === 'verified') {
				statusMessage = `Berkas pendaftaran atas nama *${app.fullName}* pada *${app.waveName}* telah *TERVERIFIKASI* oleh panitia. Silakan pantau jadwal pengumuman kelulusan secara berkala.`;
			} else if (status === 'waitlisted') {
				statusMessage = `Pendaftar atas nama *${app.fullName}* pada *${app.waveName}* saat ini berstatus *CADANGAN*. Panitia akan menginformasikan apabila kuota tersedia.`;
			} else if (status === 'rejected') {
				statusMessage = `Terima kasih telah mendaftar di ${tenantName}. Mohon maaf, saat ini pendaftar atas nama *${app.fullName}* belum dapat diterima pada *${app.waveName}*.`;
			} else {
				statusMessage = `Data pendaftaran PPDB atas nama *${app.fullName}* pada *${app.waveName}* telah kami terima dan sedang menunggu verifikasi berkas oleh panitia.`;
			}
		}

		const lines = [
			isEn
				? `Hello Mr./Mrs. *${app.parentName}*,`
				: `Assalamu'alaikum / Salam Sejahtera Bapak/Ibu *${app.parentName}*,`,
			'',
			statusMessage,
			'',
			`${isEn ? 'Registration No' : 'No. Pendaftaran'}: *${app.registrationNumber}*`,
			`NISN: ${app.nisn}`,
			...(notes.trim() ? [`${t.committeeNotes}: ${notes.trim()}`] : []),
			'',
			`${isEn ? 'Track status online' : 'Cek status & berkas online'}:`,
			statusUrl,
			'',
			`— *${tenantName}*`
		];

		return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
	}
</script>

<svelte:head>
	<title>{t.adminTitle}</title>
</svelte:head>

<div class="space-y-5">
	<!-- Top Title & Primary Actions -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-2.5">
			<div
				class="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0"
			>
				<GraduationCap class="w-5 h-5" />
			</div>
			<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
				{t.adminTitle}
			</h1>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<a
				href={publicPortalHref}
				target="_blank"
				rel="noopener noreferrer"
				class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
			>
				<ExternalLink class="w-3.5 h-3.5" />
				{t.openPublicPortal}
			</a>
			<a
				href={exportHref}
				class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
			>
				<Download class="w-3.5 h-3.5" />
				{t.exportCsv}
			</a>
			<button
				type="button"
				onclick={openCreateWaveModal}
				class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer"
			>
				<Plus class="w-3.5 h-3.5" />
				{t.addWave}
			</button>
		</div>
	</div>

	<!-- KPI Summary Cards (100% Real DB Metrics) -->
	<div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiTotal}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.total}
				</p>
			</div>
			<div
				class="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0"
			>
				<Users class="w-4 h-4" />
			</div>
		</div>

		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiSubmitted}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.submitted}
				</p>
			</div>
			<div
				class="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0"
			>
				<Clock class="w-4 h-4" />
			</div>
		</div>

		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiVerified}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.verified}
				</p>
			</div>
			<div
				class="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0"
			>
				<CircleCheck class="w-4 h-4" />
			</div>
		</div>

		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiAccepted}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.accepted}
				</p>
			</div>
			<div
				class="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0"
			>
				<Award class="w-4 h-4" />
			</div>
		</div>
	</div>

	<!-- Tabs Bar -->
	<div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
		<button
			type="button"
			onclick={() => switchTab('applicants')}
			class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer {activeTab === 'applicants'
				? 'bg-indigo-600 text-white shadow-sm'
				: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
		>
			<Users class="w-3.5 h-3.5" />
			{t.tabApplicants}
			<span
				class="text-[10px] px-1.5 py-0.5 rounded-full {activeTab === 'applicants'
					? 'bg-white/20 text-white'
					: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			>
				{data.kpi.total}
			</span>
		</button>

		<button
			type="button"
			onclick={() => switchTab('waves')}
			class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer {activeTab === 'waves'
				? 'bg-indigo-600 text-white shadow-sm'
				: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
		>
			<Calendar class="w-3.5 h-3.5" />
			{t.tabWaves}
			<span
				class="text-[10px] px-1.5 py-0.5 rounded-full {activeTab === 'waves'
					? 'bg-white/20 text-white'
					: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			>
				{data.waves.length}
			</span>
		</button>
	</div>

	{#if activeTab === 'applicants'}
		<!-- Filter Bar -->
		<form
			onsubmit={applyFilters}
			class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-wrap items-center gap-2.5"
		>
			<div class="relative flex-1 min-w-50">
				<Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
				<input
					type="text"
					bind:value={searchQuery}
					placeholder={t.searchPlaceholder}
					class="w-full py-1.5 pl-8 pr-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
				/>
			</div>

			<select
				bind:value={filterWaveId}
				onchange={() => applyFilters()}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
			>
				<option value="all">{t.allWaves}</option>
				{#each data.waves as w (w.id)}
					<option value={w.id}>{w.name}</option>
				{/each}
			</select>

			<select
				bind:value={filterStatus}
				onchange={() => applyFilters()}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
			>
				<option value="all">{t.allStatuses}</option>
				<option value="submitted">{t.statuses.submitted}</option>
				<option value="verified">{t.statuses.verified}</option>
				<option value="accepted">{t.statuses.accepted}</option>
				<option value="waitlisted">{t.statuses.waitlisted}</option>
				<option value="rejected">{t.statuses.rejected}</option>
			</select>

			<select
				bind:value={filterTrack}
				onchange={() => applyFilters()}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
			>
				<option value="all">{t.allTracks}</option>
				{#each data.availableTracks as tr (tr)}
					<option value={tr}>{tr}</option>
				{/each}
			</select>

			<button
				type="submit"
				class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer"
			>
				{common.filter}
			</button>
		</form>

		<!-- Applicants Single-Line Table -->
		<div
			class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden"
		>
			{#if data.applicants.length === 0}
				<div class="p-10 text-center space-y-2">
					<Users class="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
					<p class="text-xs font-medium text-slate-600 dark:text-slate-300">{common.noData}</p>
					<p class="text-[11px] text-slate-500 dark:text-slate-400">{t.emptyApplicantsHint}</p>
				</div>
			{:else}
				<div class="overflow-x-auto">
					<table class="w-full text-left border-collapse">
						<thead>
							<tr class="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
								<th class="w-12 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">
									No
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.colRegNum}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">
									{t.fullName}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.nisn}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.trackLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">
									{t.originSchool}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.colDocs}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{common.status}
								</th>
								<th class="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{common.actions}
								</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-200 dark:divide-slate-800">
							{#each data.applicants as app, idx (app.id)}
								{@const rowNumber = (data.pagination.page - 1) * data.pagination.limit + idx + 1}
								{@const validDocCount = app.documents.filter((d) => d.verificationStatus === 'valid').length}
								<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
									<td class="w-12 text-center text-xs text-slate-400 dark:text-slate-500 font-medium py-2.5 px-3">
										{rowNumber}
									</td>
									<td class="text-xs font-mono whitespace-nowrap text-indigo-600 dark:text-indigo-400 font-semibold py-2.5 px-3">
										{app.registrationNumber}
									</td>
									<td class="text-xs font-medium text-slate-900 dark:text-white py-2.5 px-3 whitespace-nowrap max-w-50 truncate">
										{app.fullName}
									</td>
									<td class="text-xs font-mono whitespace-nowrap text-slate-600 dark:text-slate-300 py-2.5 px-3">
										{app.nisn}
									</td>
									<td class="text-xs text-slate-700 dark:text-slate-200 py-2.5 px-3 whitespace-nowrap">
										{app.track}
									</td>
									<td class="text-xs text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap max-w-45 truncate">
										{app.originSchool || '-'}
									</td>
									<td class="text-xs text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap">
										{validDocCount}/{app.documents.length}
									</td>
									<td class="text-xs py-2.5 px-3 whitespace-nowrap">
										<span class="px-2 py-0.5 rounded-full text-[11px] font-medium {statusBadgeClass(app.status)}">
											{statusLabel(app.status)}
										</span>
									</td>
									<td class="text-right py-2.5 px-3 whitespace-nowrap">
										<div class="inline-flex items-center gap-1">
											{#if buildWhatsAppUrl(app)}
												<a
													href={buildWhatsAppUrl(app)}
													target="_blank"
													rel="noopener noreferrer"
													title={t.whatsappActionTitle}
													aria-label={t.whatsappActionTitle}
													class="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
												>
													<MessageCircle class="w-3.5 h-3.5" />
												</a>
											{/if}
											<button
												type="button"
												onclick={() => openApplicantModal(app)}
												aria-label={t.inspectVerify}
												class="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
											>
												<Eye class="w-3.5 h-3.5" />
											</button>
											<button
												type="button"
												onclick={() => (deleteApplicantTarget = app)}
												aria-label={common.delete}
												class="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
											>
												<Trash class="w-3.5 h-3.5" />
											</button>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>

				<div class="p-3 border-t border-slate-200 dark:border-slate-800">
					<TablePagination
						totalItems={data.pagination.total}
						currentPage={data.pagination.page}
						pageSize={data.pagination.limit}
						onPageChange={(nextPage) => goto(`/admin/ppdb${buildQueryString({ page: nextPage })}`)}
						onPageSizeChange={(nextLimit) =>
							goto(`/admin/ppdb${buildQueryString({ page: 1, limit: nextLimit })}`)}
					/>
				</div>
			{/if}
		</div>
	{:else}
		<!-- Multi-Tenant Portal & Subdomain Routing Card -->
		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4"
		>
			<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
				<div class="flex items-start gap-3">
					<div
						class="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0"
					>
						<Globe class="w-4 h-4" />
					</div>
					<div class="text-xs">
						<div class="flex flex-wrap items-center gap-2">
							<p class="font-semibold text-slate-900 dark:text-white">{t.tenantDomainBannerTitle}</p>
							<span
								class="px-2 py-0.5 rounded-full text-[11px] font-medium {isPpdbHomeEnabled
									? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
									: 'bg-slate-500/10 text-slate-600 dark:text-slate-400'}"
							>
								{isPpdbHomeEnabled ? t.tenantHomeEnabled : t.tenantHomeDefault}
							</span>
						</div>
						<p class="text-slate-600 dark:text-slate-300 mt-0.5">{t.tenantDomainBannerDesc}</p>
						<div class="flex flex-wrap items-center gap-3 mt-1 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
							<span>{currentOrigin}{publicPortalHref}</span>
							<span>{currentOrigin}{publicStatusHref}</span>
						</div>
					</div>
				</div>

				<form
					method="POST"
					action="?/saveTenantLanding"
					use:enhance={() => {
						return async ({ result, update }) => {
							await update();
							if (result.type === 'success') toast.success(common.saved);
							else if (result.type === 'failure') {
								const msg = (result.data as { error?: string } | undefined)?.error;
								toast.error(msg || common.error);
							}
						};
					}}
					class="shrink-0"
				>
					<input type="hidden" name="usePpdbAsHome" value={isPpdbHomeEnabled ? 'false' : 'true'} />
					<button
						type="submit"
						class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer {isPpdbHomeEnabled
							? 'border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
							: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'}"
					>
						{isPpdbHomeEnabled ? t.disablePpdbHome : t.enablePpdbHome}
					</button>
				</form>
			</div>

			<div class="border-t border-slate-200 dark:border-slate-800 pt-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
				<div class="text-xs space-y-1">
					<p class="font-medium text-slate-800 dark:text-slate-200">{t.subdomainMapTitle}</p>
					<p class="text-[11px] text-slate-500 dark:text-slate-400">{t.subdomainMapDesc}</p>
					<div class="flex flex-wrap items-center gap-1.5 pt-1">
						{#if mappedSubdomains.length === 0}
							<span class="text-[11px] text-slate-400 dark:text-slate-500">{t.noSubdomainMapped}</span>
						{:else}
							{#each mappedSubdomains as hostName (hostName)}
								<form
									method="POST"
									action="?/removePpdbDomainRoute"
									use:enhance={() => {
										return async ({ result, update }) => {
											await update();
											if (result.type === 'success') toast.success(common.saved);
										};
									}}
									class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
								>
									<input type="hidden" name="domain" value={hostName} />
									<span>{hostName} → /ppdb</span>
									<button
										type="submit"
										aria-label={common.delete}
										class="hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
									>
										<X class="w-3 h-3" />
									</button>
								</form>
							{/each}
						{/if}
					</div>
				</div>

				<form
					method="POST"
					action="?/addPpdbDomainRoute"
					use:enhance={() => {
						return async ({ result, update }) => {
							await update();
							if (result.type === 'success') {
								newSubdomainInput = '';
								toast.success(common.saved);
							} else if (result.type === 'failure') {
								const msg = (result.data as { error?: string } | undefined)?.error;
								toast.error(msg || common.error);
							}
						};
					}}
					class="flex items-center gap-2 shrink-0"
				>
					<input
						type="text"
						name="domain"
						required
						bind:value={newSubdomainInput}
						placeholder={t.subdomainPlaceholder}
						class="min-w-50 py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
					/>
					<button
						type="submit"
						class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
					>
						{t.addSubdomainBtn}
					</button>
				</form>
			</div>
		</div>

		<!-- Waves Table -->
		<div
			class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden"
		>
			{#if data.waves.length === 0}
				<div class="p-10 text-center space-y-3">
					<Calendar class="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
					<p class="text-xs font-medium text-slate-600 dark:text-slate-300">{t.emptyWavesTitle}</p>
					<button
						type="button"
						onclick={openCreateWaveModal}
						class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer"
					>
						<Plus class="w-3.5 h-3.5" />
						{t.addWave}
					</button>
				</div>
			{:else}
				<div class="overflow-x-auto">
					<table class="w-full text-left border-collapse">
						<thead>
							<tr class="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
								<th class="w-12 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">
									No
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">
									{t.waveNameLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.academicYearLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.scheduleLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.quotaLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.registrationToggle}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.announcementToggle}
								</th>
								<th class="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{common.actions}
								</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-200 dark:divide-slate-800">
							{#each data.waves as wave, idx (wave.id)}
								<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
									<td class="w-12 text-center text-xs text-slate-400 dark:text-slate-500 font-medium py-2.5 px-3">
										{idx + 1}
									</td>
									<td class="text-xs font-medium text-slate-900 dark:text-white py-2.5 px-3 whitespace-nowrap">
										{wave.name}
									</td>
									<td class="text-xs font-mono text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap">
										{wave.academicYear}
									</td>
									<td class="text-xs font-mono text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap">
										{wave.startDate} — {wave.endDate}
									</td>
									<td class="text-xs text-slate-700 dark:text-slate-200 py-2.5 px-3 whitespace-nowrap">
										{wave.applicantCount} / {wave.quota}
									</td>
									<td class="text-xs py-2.5 px-3 whitespace-nowrap">
										<form
											method="POST"
											action="?/toggleWave"
											use:enhance={() => {
												return async ({ result, update }) => {
													await update();
													if (result.type === 'success') toast.success(common.saved);
												};
											}}
										>
											<input type="hidden" name="waveId" value={wave.id} />
											<input type="hidden" name="field" value="isActive" />
											<button
												type="submit"
												class="px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors {wave.isActive
													? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
													: 'bg-slate-500/10 text-slate-600 dark:text-slate-400'}"
											>
												{wave.isActive ? t.activeOn : t.activeOff}
											</button>
										</form>
									</td>
									<td class="text-xs py-2.5 px-3 whitespace-nowrap">
										<form
											method="POST"
											action="?/toggleWave"
											use:enhance={() => {
												return async ({ result, update }) => {
													await update();
													if (result.type === 'success') toast.success(common.saved);
												};
											}}
										>
											<input type="hidden" name="waveId" value={wave.id} />
											<input type="hidden" name="field" value="announcementOpen" />
											<button
												type="submit"
												class="px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors {wave.announcementOpen
													? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
													: 'bg-amber-500/10 text-amber-600 dark:text-amber-400'}"
											>
												{wave.announcementOpen ? t.announcementOpened : t.announcementClosed}
											</button>
										</form>
									</td>
									<td class="text-right py-2.5 px-3 whitespace-nowrap">
										<div class="inline-flex items-center gap-1">
											<button
												type="button"
												onclick={() => openEditWaveModal(wave)}
												aria-label={common.edit}
												class="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
											>
												<PenLine class="w-3.5 h-3.5" />
											</button>
											<button
												type="button"
												onclick={() => (deleteWaveTarget = wave)}
												aria-label={common.delete}
												class="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
											>
												<Trash class="w-3.5 h-3.5" />
											</button>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	{/if}
</div>

<!-- Applicant Detail & Verification Modal -->
{#if detailApplicant}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (selectedApplicantId = null)}
		></div>

		<div
			class="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-5"
		>
			<div class="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
				<div>
					<p class="text-[11px] font-mono font-semibold text-indigo-600 dark:text-indigo-400">
						{detailApplicant.registrationNumber}
					</p>
					<h2 class="text-base font-bold text-slate-900 dark:text-white">
						{detailApplicant.fullName}
					</h2>
					<p class="text-[11px] text-slate-500 dark:text-slate-400">
						{detailApplicant.waveName} • {detailApplicant.track} — {detailApplicant.program}
					</p>
				</div>
				<button
					type="button"
					onclick={() => (selectedApplicantId = null)}
					aria-label={common.close}
					class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Biodata Grid -->
			<div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
				<div>
					<span class="text-[11px] text-slate-500 dark:text-slate-400">{t.nisn}</span>
					<p class="font-mono font-medium text-slate-900 dark:text-white">{detailApplicant.nisn}</p>
				</div>
				<div>
					<span class="text-[11px] text-slate-500 dark:text-slate-400">{t.nik}</span>
					<p class="font-mono font-medium text-slate-900 dark:text-white">{detailApplicant.nik || '-'}</p>
				</div>
				<div>
					<span class="text-[11px] text-slate-500 dark:text-slate-400">{t.gender}</span>
					<p class="font-medium text-slate-900 dark:text-white">
						{detailApplicant.gender === 'P' ? t.genderFemale : t.genderMale}
					</p>
				</div>
				<div>
					<span class="text-[11px] text-slate-500 dark:text-slate-400">{t.originSchool}</span>
					<p class="font-medium text-slate-900 dark:text-white">
						{detailApplicant.originSchool || '-'}
					</p>
				</div>
				<div>
					<span class="text-[11px] text-slate-500 dark:text-slate-400">{t.averageScore}</span>
					<p class="font-medium text-slate-900 dark:text-white">
						{detailApplicant.averageScore ?? '-'}
					</p>
				</div>
				<div>
					<span class="text-[11px] text-slate-500 dark:text-slate-400">{t.parentPhone}</span>
					<p class="font-mono font-medium text-slate-900 dark:text-white">
						{detailApplicant.parentName} ({detailApplicant.parentPhone})
					</p>
				</div>
				<div class="col-span-2 sm:col-span-3">
					<span class="text-[11px] text-slate-500 dark:text-slate-400">{t.address}</span>
					<p class="font-medium text-slate-900 dark:text-white">{detailApplicant.address}</p>
				</div>
			</div>

			<!-- Documents Verification -->
			<div class="space-y-2">
				<h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.documentChecklist}
				</h3>
				{#if detailApplicant.documents.length === 0}
					<p class="text-xs text-slate-500 dark:text-slate-400">{t.noDocumentsUploaded}</p>
				{:else}
					<div class="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
						{#each detailApplicant.documents as doc (doc.id)}
							<div class="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
								<div class="flex items-center gap-2 min-w-0">
									<FileText class="w-4 h-4 text-slate-400 shrink-0" />
									<div class="min-w-0">
										<a
											href={doc.fileUrl}
											target="_blank"
											rel="noopener noreferrer"
											class="font-medium text-indigo-600 dark:text-indigo-400 hover:underline truncate block"
										>
											{docTypeLabel(doc.docType)} — {doc.fileName}
										</a>
									</div>
								</div>

								<div class="flex items-center gap-1.5">
									<span class="px-2 py-0.5 rounded-full text-[11px] font-medium {docBadgeClass(doc.verificationStatus)}">
										{docStatusLabel(doc.verificationStatus)}
									</span>

									<form
										method="POST"
										action="?/verifyDocument"
										use:enhance={() => {
											return async ({ result, update }) => {
												await update();
												if (result.type === 'success') toast.success(common.saved);
											};
										}}
									>
										<input type="hidden" name="documentId" value={doc.id} />
										<input type="hidden" name="verificationStatus" value="valid" />
										<button
											type="submit"
											title={t.markDocValid}
											class="p-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
										>
											<Check class="w-3.5 h-3.5" />
										</button>
									</form>

									<form
										method="POST"
										action="?/verifyDocument"
										use:enhance={() => {
											return async ({ result, update }) => {
												await update();
												if (result.type === 'success') toast.success(common.saved);
											};
										}}
									>
										<input type="hidden" name="documentId" value={doc.id} />
										<input type="hidden" name="verificationStatus" value="invalid" />
										<button
											type="submit"
											title={t.markDocInvalid}
											class="p-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
										>
											<CircleAlert class="w-3.5 h-3.5" />
										</button>
									</form>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Decision & Notes Form -->
			<form
				method="POST"
				action="?/updateApplicantStatus"
				use:enhance={() => {
					isSavingApplicant = true;
					return async ({ result, update }) => {
						isSavingApplicant = false;
						await update();
						if (result.type === 'success') {
							toast.success(common.saved);
							selectedApplicantId = null;
						}
					};
				}}
				class="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4"
			>
				<input type="hidden" name="applicantId" value={detailApplicant.id} />
				<div>
					<label
						for="modal-applicant-status"
						class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
					>
						{t.selectionDecision}
					</label>
					<select
						id="modal-applicant-status"
						name="status"
						bind:value={modalStatus}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
					>
						<option value="submitted">{t.statuses.submitted}</option>
						<option value="verified">{t.statuses.verified}</option>
						<option value="accepted">{t.statuses.accepted}</option>
						<option value="waitlisted">{t.statuses.waitlisted}</option>
						<option value="rejected">{t.statuses.rejected}</option>
					</select>
				</div>

				<div>
					<label
						for="modal-reviewer-notes"
						class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
					>
						{t.committeeNotes}
					</label>
					<textarea
						id="modal-reviewer-notes"
						name="reviewerNotes"
						rows="2"
						bind:value={modalReviewerNotes}
						placeholder={t.committeeNotesPlaceholder}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
					></textarea>
				</div>

				<div class="flex flex-wrap items-center justify-between gap-2">
					{#if buildWhatsAppUrl(detailApplicant, modalStatus, modalReviewerNotes)}
						<a
							href={buildWhatsAppUrl(detailApplicant, modalStatus, modalReviewerNotes)}
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-emerald-200 dark:border-emerald-800/60 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 transition-colors"
						>
							<MessageCircle class="w-3.5 h-3.5" />
							{t.sendWhatsapp}
						</a>
					{:else}
						<span></span>
					{/if}

					<div class="flex items-center gap-2">
						<button
							type="button"
							onclick={() => (selectedApplicantId = null)}
							class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
						>
							{common.cancel}
						</button>
						<button
							type="submit"
							disabled={isSavingApplicant}
							class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer disabled:opacity-50"
						>
							{isSavingApplicant ? common.saving : common.save}
						</button>
					</div>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- Create / Edit Wave Modal -->
{#if waveModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (waveModalOpen = false)}
		></div>

		<form
			method="POST"
			action={editingWaveId ? '?/updateWave' : '?/createWave'}
			use:enhance={() => {
				isSavingWave = true;
				return async ({ result, update }) => {
					isSavingWave = false;
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						waveModalOpen = false;
					}
				};
			}}
			class="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			{#if editingWaveId}
				<input type="hidden" name="waveId" value={editingWaveId} />
			{/if}

			<div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
				<h2 class="text-sm font-bold text-slate-900 dark:text-white">
					{editingWaveId ? t.editWaveTitle : t.createWaveTitle}
				</h2>
				<button
					type="button"
					onclick={() => (waveModalOpen = false)}
					aria-label={common.close}
					class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="wave-name" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.waveNameLabel} *
					</label>
					<input
						id="wave-name"
						name="name"
						type="text"
						required
						bind:value={waveName}
						placeholder="Gelombang 1 PPDB"
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>
				<div>
					<label for="wave-year" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.academicYearLabel} *
					</label>
					<input
						id="wave-year"
						name="academicYear"
						type="text"
						required
						bind:value={waveAcademicYear}
						placeholder="2026/2027"
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>
				<div>
					<label for="wave-start" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.startDateLabel} *
					</label>
					<input
						id="wave-start"
						name="startDate"
						type="date"
						required
						bind:value={waveStartDate}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>
				<div>
					<label for="wave-end" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.endDateLabel} *
					</label>
					<input
						id="wave-end"
						name="endDate"
						type="date"
						required
						bind:value={waveEndDate}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
				<div class="sm:col-span-2">
					<label for="wave-tracks" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.tracksCsvLabel}
					</label>
					<input
						id="wave-tracks"
						name="tracks"
						type="text"
						bind:value={waveTracks}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>
				<div>
					<label for="wave-quota" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.quotaLabel} *
					</label>
					<input
						id="wave-quota"
						name="quota"
						type="number"
						min="1"
						required
						bind:value={waveQuota}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>
			</div>

			<div>
				<label for="wave-programs" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.programsCsvLabel}
				</label>
				<input
					id="wave-programs"
					name="programs"
					type="text"
					bind:value={wavePrograms}
					class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
				/>
			</div>

			<div>
				<label for="wave-notes" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.waveNotesLabel}
				</label>
				<textarea
					id="wave-notes"
					name="notes"
					rows="2"
					bind:value={waveNotes}
					class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
				></textarea>
			</div>

			<div class="flex flex-wrap items-center gap-4 text-xs">
				<label class="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
					<input type="checkbox" name="isActive" bind:checked={waveIsActive} class="rounded border-slate-300" />
					<span>{t.registrationToggle}</span>
				</label>
				<label class="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
					<input
						type="checkbox"
						name="announcementOpen"
						bind:checked={waveAnnouncementOpen}
						class="rounded border-slate-300"
					/>
					<span>{t.announcementToggle}</span>
				</label>
			</div>

			<div class="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
				<button
					type="button"
					onclick={() => (waveModalOpen = false)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
				>
					{common.cancel}
				</button>
				<button
					type="submit"
					disabled={isSavingWave}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer disabled:opacity-50"
				>
					{isSavingWave ? common.saving : common.save}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Delete Applicant Confirm Modal -->
{#if deleteApplicantTarget}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (deleteApplicantTarget = null)}
		></div>
		<form
			method="POST"
			action="?/deleteApplicant"
			use:enhance={() => {
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						deleteApplicantTarget = null;
					}
				};
			}}
			class="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			<input type="hidden" name="applicantId" value={deleteApplicantTarget.id} />
			<h3 class="text-sm font-bold text-slate-900 dark:text-white">{t.confirmDeleteApplicantTitle}</h3>
			<p class="text-xs text-slate-600 dark:text-slate-300">
				{deleteApplicantTarget.fullName} ({deleteApplicantTarget.registrationNumber})
			</p>
			<div class="flex justify-end gap-2">
				<button
					type="button"
					onclick={() => (deleteApplicantTarget = null)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
				>
					{common.cancel}
				</button>
				<button
					type="submit"
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white shadow-sm cursor-pointer"
				>
					{common.delete}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Delete Wave Confirm Modal -->
{#if deleteWaveTarget}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (deleteWaveTarget = null)}
		></div>
		<form
			method="POST"
			action="?/deleteWave"
			use:enhance={() => {
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						deleteWaveTarget = null;
					}
				};
			}}
			class="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			<input type="hidden" name="waveId" value={deleteWaveTarget.id} />
			<h3 class="text-sm font-bold text-slate-900 dark:text-white">{t.confirmDeleteWaveTitle}</h3>
			<p class="text-xs text-slate-600 dark:text-slate-300">{deleteWaveTarget.name}</p>
			<div class="flex justify-end gap-2">
				<button
					type="button"
					onclick={() => (deleteWaveTarget = null)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
				>
					{common.cancel}
				</button>
				<button
					type="submit"
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white shadow-sm cursor-pointer"
				>
					{common.delete}
				</button>
			</div>
		</form>
	</div>
{/if}
