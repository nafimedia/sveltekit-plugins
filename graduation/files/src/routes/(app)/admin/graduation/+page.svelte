<script lang="ts">
	import type { PageData } from './$types';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import TablePagination from '$lib/components/ui/TablePagination.svelte';
	import type { PeriodWithStats, StudentWithPeriod } from '$lib/server/services/graduation.service';
	import {
		ScrollText,
		Users,
		CircleCheck,
		Clock,
		Eye,
		Search,
		Download,
		Upload,
		ExternalLink,
		Plus,
		PenLine,
		Trash,
		Calendar,
		X,
		Globe
	} from '@lucide/svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const t = $derived(i18n.t.graduation);
	const common = $derived(i18n.t.common);

	const activeTab = $derived(page.url.searchParams.get('tab') === 'periods' ? 'periods' : 'students');
	const publicPortalHref = '/kelulusan';
	const currentOrigin = $derived(page.url.origin);
	const isGraduationHomeEnabled = $derived(data.portalConfig?.landingPath === '/kelulusan');
	const mappedSubdomains = $derived(data.portalConfig?.graduationSubdomains || []);
	let newSubdomainInput = $state('');

	// Filters
	let searchQuery = $state('');
	let filterPeriodId = $state('all');
	let filterStatus = $state('all');
	let filterClassName = $state('all');

	$effect.pre(() => {
		searchQuery = data.filters.search || '';
		filterPeriodId = data.filters.periodId || 'all';
		filterStatus = data.filters.status || 'all';
		filterClassName = data.filters.className || 'all';
	});

	// Student modal state
	let studentModalOpen = $state(false);
	let editingStudentId = $state<string | null>(null);
	let stPeriodId = $state('');
	let stNisn = $state('');
	let stNis = $state('');
	let stExamNumber = $state('');
	let stFullName = $state('');
	let stBirthPlace = $state('');
	let stBirthDate = $state('');
	let stClassName = $state('');
	let stMajor = $state('');
	let stParentName = $state('');
	let stAverageScore = $state('');
	let stScoresText = $state('');
	let stStatus = $state('passed');
	let stSklNumber = $state('');
	let stNotes = $state('');
	let isSavingStudent = $state(false);
	let deleteStudentTarget = $state<StudentWithPeriod | null>(null);

	function openCreateStudentModal() {
		editingStudentId = null;
		stPeriodId = data.periods[0]?.id || '';
		stNisn = '';
		stNis = '';
		stExamNumber = '';
		stFullName = '';
		stBirthPlace = '';
		stBirthDate = '2008-05-15';
		stClassName = '';
		stMajor = '';
		stParentName = '';
		stAverageScore = '';
		stScoresText = '';
		stStatus = 'passed';
		stSklNumber = '';
		stNotes = '';
		studentModalOpen = true;
	}

	function openEditStudentModal(s: StudentWithPeriod) {
		editingStudentId = s.id;
		stPeriodId = s.periodId;
		stNisn = s.nisn;
		stNis = s.nis || '';
		stExamNumber = s.examNumber || '';
		stFullName = s.fullName;
		stBirthPlace = s.birthPlace || '';
		stBirthDate = s.birthDate;
		stClassName = s.className || '';
		stMajor = s.major || '';
		stParentName = s.parentName || '';
		stAverageScore = s.averageScore !== null && s.averageScore !== undefined ? String(s.averageScore) : '';
		stScoresText = Array.isArray(s.scoresJson)
			? s.scoresJson.map((entry) => `${entry.subject}: ${entry.score}`).join('\n')
			: '';
		stStatus = s.status;
		stSklNumber = s.sklNumber || '';
		stNotes = s.notes || '';
		studentModalOpen = true;
	}

	// CSV Import modal
	let importModalOpen = $state(false);
	let importPeriodId = $state('');
	let importCsvText = $state('');
	let isImportingCsv = $state(false);

	function openImportModal() {
		importPeriodId = data.periods[0]?.id || '';
		importCsvText = '';
		importModalOpen = true;
	}

	function downloadCsvTemplate() {
		if (typeof window === 'undefined') return;
		const csv = [
			'nisn,nis,no_ujian,nama_lengkap,tempat_lahir,tanggal_lahir,kelas,jurusan,nama_ortu,rata_rata,status,no_skl',
			'0081234567,2024001,U-2026-001,Ahmad Fauzi,Banyumas,2008-05-15,XII IPA 1,IPA,Budi Santoso,89.40,passed,421/SKL/2026/001'
		].join('\r\n');
		const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'template-kelulusan.csv';
		a.click();
		URL.revokeObjectURL(url);
	}

	// Period modal
	let periodModalOpen = $state(false);
	let editingPeriodId = $state<string | null>(null);
	let prTitle = $state('');
	let prAcademicYear = $state('2025/2026');
	let prLetterPrefix = $state('421/SKL/2026');
	let prSchoolName = $state('');
	let prSchoolAddress = $state('');
	let prPrincipalName = $state('');
	let prPrincipalNip = $state('');
	let prIssueCity = $state('');
	let prIssueDate = $state(new Date().toISOString().slice(0, 10));
	let prReleaseAt = $state(new Date().toISOString().slice(0, 16));
	let prIsActive = $state(true);
	let prIsPublished = $state(false);
	let prNote = $state('');
	let isSavingPeriod = $state(false);
	let deletePeriodTarget = $state<PeriodWithStats | null>(null);

	function formatLocalDatetime(val: Date | string): string {
		const d = new Date(val);
		if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 16);
		const pad = (n: number) => String(n).padStart(2, '0');
		return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
	}

	function openCreatePeriodModal() {
		editingPeriodId = null;
		prTitle = 'Pengumuman Kelulusan Siswa';
		prAcademicYear = '2025/2026';
		prLetterPrefix = '421/SKL/2026';
		prSchoolName = '';
		prSchoolAddress = '';
		prPrincipalName = '';
		prPrincipalNip = '';
		prIssueCity = '';
		prIssueDate = new Date().toISOString().slice(0, 10);
		prReleaseAt = formatLocalDatetime(new Date());
		prIsActive = true;
		prIsPublished = false;
		prNote = '';
		periodModalOpen = true;
	}

	function openEditPeriodModal(p: PeriodWithStats) {
		editingPeriodId = p.id;
		prTitle = p.title;
		prAcademicYear = p.academicYear;
		prLetterPrefix = p.letterNumberPrefix || '';
		prSchoolName = p.schoolName || '';
		prSchoolAddress = p.schoolAddress || '';
		prPrincipalName = p.principalName || '';
		prPrincipalNip = p.principalNip || '';
		prIssueCity = p.issueCity || '';
		prIssueDate = p.issueDate || new Date().toISOString().slice(0, 10);
		prReleaseAt = formatLocalDatetime(p.releaseAt);
		prIsActive = p.isActive;
		prIsPublished = p.isPublished;
		prNote = p.announcementNote || '';
		periodModalOpen = true;
	}

	function buildQueryString(overrides: Record<string, string | number> = {}): string {
		const params = new URLSearchParams();
		const qSearch = overrides.search !== undefined ? String(overrides.search) : searchQuery.trim();
		const qPeriod = overrides.periodId !== undefined ? String(overrides.periodId) : filterPeriodId;
		const qStatus = overrides.status !== undefined ? String(overrides.status) : filterStatus;
		const qClass = overrides.className !== undefined ? String(overrides.className) : filterClassName;
		const qPage = overrides.page !== undefined ? Number(overrides.page) : data.pagination.page;
		const qLimit = overrides.limit !== undefined ? Number(overrides.limit) : data.pagination.limit;

		if (qSearch) params.set('search', qSearch);
		if (qPeriod && qPeriod !== 'all') params.set('periodId', qPeriod);
		if (qStatus && qStatus !== 'all') params.set('status', qStatus);
		if (qClass && qClass !== 'all') params.set('className', qClass);
		if (qPage > 1) params.set('page', String(qPage));
		if (qLimit !== 20) params.set('limit', String(qLimit));

		const qs = params.toString();
		return qs ? `?${qs}` : '';
	}

	function applyFilters(e?: Event) {
		e?.preventDefault();
		goto(`/admin/graduation${buildQueryString({ page: 1 })}`);
	}

	const exportHref = $derived(`/admin/graduation/export${buildQueryString({ page: 1, limit: 20 })}`);

	function switchTab(tab: 'students' | 'periods') {
		goto(tab === 'periods' ? '/admin/graduation?tab=periods' : '/admin/graduation');
	}

	function statusBadgeClass(status: string): string {
		if (status === 'passed') return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
		if (status === 'conditional') return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
		if (status === 'failed') return 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
		return 'bg-slate-500/10 text-slate-600 dark:text-slate-300';
	}

	function statusLabel(status: string): string {
		const map = t.statuses as Record<string, string>;
		return map[status] || status;
	}
</script>

<svelte:head>
	<title>{t.adminTitle}</title>
</svelte:head>

<div class="space-y-5">
	<!-- Top Bar -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-2.5">
			<div
				class="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0"
			>
				<ScrollText class="w-5 h-5" />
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
				{t.openPortalBtn}
			</a>
			<a
				href={exportHref}
				class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
			>
				<Download class="w-3.5 h-3.5" />
				{t.exportCsvBtn}
			</a>
			<button
				type="button"
				onclick={openImportModal}
				disabled={data.periods.length === 0}
				class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
			>
				<Upload class="w-3.5 h-3.5" />
				{t.importCsvBtn}
			</button>
			<button
				type="button"
				onclick={data.periods.length === 0 ? openCreatePeriodModal : openCreateStudentModal}
				class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer"
			>
				<Plus class="w-3.5 h-3.5" />
				{data.periods.length === 0 ? t.addPeriodBtn : t.addStudentBtn}
			</button>
		</div>
	</div>

	<!-- KPI Cards -->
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
			<div class="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
				<Users class="w-4 h-4" />
			</div>
		</div>

		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiPassed}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.passed}
				</p>
			</div>
			<div class="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
				<CircleCheck class="w-4 h-4" />
			</div>
		</div>

		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiPending}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.pending}
				</p>
			</div>
			<div class="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
				<Clock class="w-4 h-4" />
			</div>
		</div>

		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiOpened}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.opened}
				</p>
			</div>
			<div class="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
				<Eye class="w-4 h-4" />
			</div>
		</div>
	</div>

	<!-- Tabs Bar -->
	<div class="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
		<button
			type="button"
			onclick={() => switchTab('students')}
			class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer {activeTab === 'students'
				? 'bg-indigo-600 text-white shadow-sm'
				: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
		>
			<Users class="w-3.5 h-3.5" />
			{t.tabStudents}
			<span
				class="text-[10px] px-1.5 py-0.5 rounded-full {activeTab === 'students'
					? 'bg-white/20 text-white'
					: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			>
				{data.kpi.total}
			</span>
		</button>

		<button
			type="button"
			onclick={() => switchTab('periods')}
			class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer {activeTab === 'periods'
				? 'bg-indigo-600 text-white shadow-sm'
				: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
		>
			<Calendar class="w-3.5 h-3.5" />
			{t.tabPeriods}
			<span
				class="text-[10px] px-1.5 py-0.5 rounded-full {activeTab === 'periods'
					? 'bg-white/20 text-white'
					: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			>
				{data.periods.length}
			</span>
		</button>
	</div>

	{#if activeTab === 'students'}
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
				bind:value={filterPeriodId}
				onchange={() => applyFilters()}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
			>
				<option value="all">{t.allPeriods}</option>
				{#each data.periods as p (p.id)}
					<option value={p.id}>{p.title} ({p.academicYear})</option>
				{/each}
			</select>

			<select
				bind:value={filterStatus}
				onchange={() => applyFilters()}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
			>
				<option value="all">{t.allStatuses}</option>
				<option value="passed">{t.statuses.passed}</option>
				<option value="conditional">{t.statuses.conditional}</option>
				<option value="failed">{t.statuses.failed}</option>
				<option value="pending">{t.statuses.pending}</option>
			</select>

			<select
				bind:value={filterClassName}
				onchange={() => applyFilters()}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
			>
				<option value="all">{t.allClasses}</option>
				{#each data.availableClasses as cls (cls)}
					<option value={cls}>{cls}</option>
				{/each}
			</select>

			<button
				type="submit"
				class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer"
			>
				{common.filter}
			</button>
		</form>

		<!-- Students Single-Line Table -->
		<div
			class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden"
		>
			{#if data.students.length === 0}
				<div class="p-10 text-center space-y-2">
					<Users class="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
					<p class="text-xs font-medium text-slate-600 dark:text-slate-300">{common.noData}</p>
					<p class="text-[11px] text-slate-500 dark:text-slate-400">{t.emptyStudentsHint}</p>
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
									{t.nisn}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">
									{t.fullName}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.classLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.averageScoreLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.verifyCodeLabel}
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
							{#each data.students as st, idx (st.id)}
								{@const rowNum = (data.pagination.page - 1) * data.pagination.limit + idx + 1}
								<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
									<td class="w-12 text-center text-xs text-slate-400 dark:text-slate-500 font-medium py-2.5 px-3">
										{rowNum}
									</td>
									<td class="text-xs font-mono whitespace-nowrap text-slate-700 dark:text-slate-300 py-2.5 px-3">
										{st.nisn}
									</td>
									<td class="text-xs font-medium text-slate-900 dark:text-white py-2.5 px-3 whitespace-nowrap max-w-50 truncate">
										{st.fullName}
									</td>
									<td class="text-xs text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap">
										{st.className || '-'}
									</td>
									<td class="text-xs font-mono text-slate-700 dark:text-slate-200 py-2.5 px-3 whitespace-nowrap">
										{st.averageScore ?? '-'}
									</td>
									<td class="text-xs font-mono text-indigo-600 dark:text-indigo-400 py-2.5 px-3 whitespace-nowrap">
										{st.verificationCode}
									</td>
									<td class="text-xs py-2.5 px-3 whitespace-nowrap">
										<span class="px-2 py-0.5 rounded-full text-[11px] font-medium {statusBadgeClass(st.status)}">
											{statusLabel(st.status)}
										</span>
									</td>
									<td class="text-right py-2.5 px-3 whitespace-nowrap">
										<div class="inline-flex items-center gap-1">
											<a
												href={`/kelulusan/verifikasi/${encodeURIComponent(st.verificationCode)}`}
												target="_blank"
												rel="noopener noreferrer"
												aria-label={t.verifyOnlineLink}
												class="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
											>
												<ExternalLink class="w-3.5 h-3.5" />
											</a>
											<button
												type="button"
												onclick={() => openEditStudentModal(st)}
												aria-label={common.edit}
												class="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
											>
												<PenLine class="w-3.5 h-3.5" />
											</button>
											<button
												type="button"
												onclick={() => (deleteStudentTarget = st)}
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
						onPageChange={(nextPage) => goto(`/admin/graduation${buildQueryString({ page: nextPage })}`)}
						onPageSizeChange={(nextLimit) =>
							goto(`/admin/graduation${buildQueryString({ page: 1, limit: nextLimit })}`)}
					/>
				</div>
			{/if}
		</div>
	{:else}
		<!-- Multi-Tenant Portal Routing Card -->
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
								class="px-2 py-0.5 rounded-full text-[11px] font-medium {isGraduationHomeEnabled
									? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
									: 'bg-slate-500/10 text-slate-600 dark:text-slate-400'}"
							>
								{isGraduationHomeEnabled ? t.tenantHomeEnabled : t.tenantHomeDefault}
							</span>
						</div>
						<p class="text-slate-600 dark:text-slate-300 mt-0.5">{t.tenantDomainBannerDesc}</p>
						<p class="mt-1 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
							{currentOrigin}{publicPortalHref}
						</p>
					</div>
				</div>

				<form
					method="POST"
					action="?/saveTenantLanding"
					use:enhance={() => {
						return async ({ result, update }) => {
							await update();
							if (result.type === 'success') toast.success(common.saved);
						};
					}}
					class="shrink-0"
				>
					<input type="hidden" name="useGraduationAsHome" value={isGraduationHomeEnabled ? 'false' : 'true'} />
					<button
						type="submit"
						class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer {isGraduationHomeEnabled
							? 'border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
							: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'}"
					>
						{isGraduationHomeEnabled ? t.disableGradHome : t.enableGradHome}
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
									action="?/removeGraduationDomainRoute"
									use:enhance={() => {
										return async ({ result, update }) => {
											await update();
											if (result.type === 'success') toast.success(common.saved);
										};
									}}
									class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
								>
									<input type="hidden" name="domain" value={hostName} />
									<span>{hostName} → /kelulusan</span>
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
					action="?/addGraduationDomainRoute"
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
						class="min-w-50 py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
					/>
					<button
						type="submit"
						class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
					>
						{t.addSubdomainBtn}
					</button>
				</form>
			</div>
		</div>

		<!-- Periods Table -->
		<div
			class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden"
		>
			<div class="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
				<span class="text-xs font-semibold text-slate-800 dark:text-slate-200">{t.tabPeriods}</span>
				<button
					type="button"
					onclick={openCreatePeriodModal}
					class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer"
				>
					<Plus class="w-3.5 h-3.5" />
					{t.addPeriodBtn}
				</button>
			</div>

			{#if data.periods.length === 0}
				<div class="p-10 text-center space-y-2">
					<Calendar class="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
					<p class="text-xs font-medium text-slate-600 dark:text-slate-300">{t.emptyPeriodsTitle}</p>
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
									{t.periodTitleLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.academicYearLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.releaseAtLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.studentCountCol}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.periodActiveToggle}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.periodPublishToggle}
								</th>
								<th class="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{common.actions}
								</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-200 dark:divide-slate-800">
							{#each data.periods as period, idx (period.id)}
								<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
									<td class="w-12 text-center text-xs text-slate-400 dark:text-slate-500 font-medium py-2.5 px-3">
										{idx + 1}
									</td>
									<td class="text-xs font-medium text-slate-900 dark:text-white py-2.5 px-3 whitespace-nowrap">
										{period.title}
									</td>
									<td class="text-xs font-mono text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap">
										{period.academicYear}
									</td>
									<td class="text-xs font-mono text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap">
										{new Date(period.releaseAt).toLocaleString('id-ID', {
											dateStyle: 'short',
											timeStyle: 'short'
										})}
									</td>
									<td class="text-xs text-slate-700 dark:text-slate-200 py-2.5 px-3 whitespace-nowrap">
										{period.passedCount} / {period.studentCount}
									</td>
									<td class="text-xs py-2.5 px-3 whitespace-nowrap">
										<form
											method="POST"
											action="?/togglePeriod"
											use:enhance={() => {
												return async ({ result, update }) => {
													await update();
													if (result.type === 'success') toast.success(common.saved);
												};
											}}
										>
											<input type="hidden" name="periodId" value={period.id} />
											<input type="hidden" name="field" value="isActive" />
											<button
												type="submit"
												class="px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer {period.isActive
													? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
													: 'bg-slate-500/10 text-slate-600 dark:text-slate-400'}"
											>
												{period.isActive ? t.activeLabel : t.inactiveLabel}
											</button>
										</form>
									</td>
									<td class="text-xs py-2.5 px-3 whitespace-nowrap">
										<form
											method="POST"
											action="?/togglePeriod"
											use:enhance={() => {
												return async ({ result, update }) => {
													await update();
													if (result.type === 'success') toast.success(common.saved);
												};
											}}
										>
											<input type="hidden" name="periodId" value={period.id} />
											<input type="hidden" name="field" value="isPublished" />
											<button
												type="submit"
												class="px-2 py-0.5 rounded-full text-[11px] font-medium cursor-pointer {period.isPublished
													? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
													: 'bg-amber-500/10 text-amber-600 dark:text-amber-400'}"
											>
												{period.isPublished ? t.publishedLabel : t.hiddenLabel}
											</button>
										</form>
									</td>
									<td class="text-right py-2.5 px-3 whitespace-nowrap">
										<div class="inline-flex items-center gap-1">
											<button
												type="button"
												onclick={() => openEditPeriodModal(period)}
												aria-label={common.edit}
												class="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
											>
												<PenLine class="w-3.5 h-3.5" />
											</button>
											<button
												type="button"
												onclick={() => (deletePeriodTarget = period)}
												aria-label={common.delete}
												class="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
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

<!-- Create / Edit Student Modal -->
{#if studentModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (studentModalOpen = false)}
		></div>

		<form
			method="POST"
			action={editingStudentId ? '?/updateStudent' : '?/createStudent'}
			use:enhance={() => {
				isSavingStudent = true;
				return async ({ result, update }) => {
					isSavingStudent = false;
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						studentModalOpen = false;
					} else if (result.type === 'failure') {
						const msg = (result.data as { error?: string } | undefined)?.error;
						toast.error(msg || common.error);
					}
				};
			}}
			class="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			{#if editingStudentId}
				<input type="hidden" name="studentId" value={editingStudentId} />
			{/if}

			<div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
				<h2 class="text-sm font-bold text-slate-900 dark:text-white">
					{editingStudentId ? t.editStudentTitle : t.createStudentTitle}
				</h2>
				<button
					type="button"
					onclick={() => (studentModalOpen = false)}
					aria-label={common.close}
					class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				{#if !editingStudentId}
					<div>
						<label for="st-period" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
							{t.periodTitleLabel} *
						</label>
						<select
							id="st-period"
							name="periodId"
							required
							bind:value={stPeriodId}
							class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
						>
							{#each data.periods as p (p.id)}
								<option value={p.id}>{p.title} ({p.academicYear})</option>
							{/each}
						</select>
					</div>
				{/if}

				<div>
					<label for="st-fullname" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.fullName} *
					</label>
					<input
						id="st-fullname"
						name="fullName"
						type="text"
						required
						bind:value={stFullName}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-nisn" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.nisn} *
					</label>
					<input
						id="st-nisn"
						name="nisn"
						type="text"
						required
						bind:value={stNisn}
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-birthdate" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.birthDate} *
					</label>
					<input
						id="st-birthdate"
						name="birthDate"
						type="date"
						required
						bind:value={stBirthDate}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-birthplace" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.birthPlaceLabel}
					</label>
					<input
						id="st-birthplace"
						name="birthPlace"
						type="text"
						bind:value={stBirthPlace}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-nis" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						NIS
					</label>
					<input
						id="st-nis"
						name="nis"
						type="text"
						bind:value={stNis}
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-exam" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.examNumberLabel}
					</label>
					<input
						id="st-exam"
						name="examNumber"
						type="text"
						bind:value={stExamNumber}
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-class" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.classLabel}
					</label>
					<input
						id="st-class"
						name="className"
						type="text"
						bind:value={stClassName}
						placeholder="XII IPA 1"
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-major" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.majorLabel}
					</label>
					<input
						id="st-major"
						name="major"
						type="text"
						bind:value={stMajor}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-parent" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.parentNameLabel}
					</label>
					<input
						id="st-parent"
						name="parentName"
						type="text"
						bind:value={stParentName}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-avg" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.averageScoreLabel}
					</label>
					<input
						id="st-avg"
						name="averageScore"
						type="number"
						step="0.01"
						bind:value={stAverageScore}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-skl" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.sklNumberLabel}
					</label>
					<input
						id="st-skl"
						name="sklNumber"
						type="text"
						bind:value={stSklNumber}
						placeholder="421/SKL/2026/001"
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="st-status" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{common.status} *
					</label>
					<select
						id="st-status"
						name="status"
						bind:value={stStatus}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					>
						<option value="passed">{t.statuses.passed}</option>
						<option value="conditional">{t.statuses.conditional}</option>
						<option value="failed">{t.statuses.failed}</option>
						<option value="pending">{t.statuses.pending}</option>
					</select>
				</div>
			</div>

			<div>
				<label for="st-scores" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.scoresTextLabel}
				</label>
				<textarea
					id="st-scores"
					name="scoresText"
					rows="3"
					bind:value={stScoresText}
					placeholder={t.scoresTextPlaceholder}
					class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
				></textarea>
			</div>

			<div>
				<label for="st-notes" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.notesLabel}
				</label>
				<textarea
					id="st-notes"
					name="notes"
					rows="2"
					bind:value={stNotes}
					class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
				></textarea>
			</div>

			<div class="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
				<button
					type="button"
					onclick={() => (studentModalOpen = false)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
				>
					{common.cancel}
				</button>
				<button
					type="submit"
					disabled={isSavingStudent}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer disabled:opacity-50"
				>
					{isSavingStudent ? common.saving : common.save}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Bulk CSV Import Modal -->
{#if importModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (importModalOpen = false)}
		></div>

		<form
			method="POST"
			action="?/importCsv"
			enctype="multipart/form-data"
			use:enhance={() => {
				isImportingCsv = true;
				return async ({ result, update }) => {
					isImportingCsv = false;
					await update();
					if (result.type === 'success') {
						const summary = (
							result.data as { importResult?: { imported: number; skipped: number } } | undefined
						)?.importResult;
						toast.success(
							summary
								? `${common.saved} (${summary.imported} ok, ${summary.skipped} skip)`
								: common.saved
						);
						importModalOpen = false;
					} else if (result.type === 'failure') {
						const msg = (result.data as { error?: string } | undefined)?.error;
						toast.error(msg || common.error);
					}
				};
			}}
			class="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			<div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
				<h2 class="text-sm font-bold text-slate-900 dark:text-white">{t.importCsvTitle}</h2>
				<button
					type="button"
					onclick={() => (importModalOpen = false)}
					aria-label={common.close}
					class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
				<span>{t.importCsvHint}</span>
				<button
					type="button"
					onclick={downloadCsvTemplate}
					class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium shrink-0 cursor-pointer"
				>
					<Download class="w-3 h-3" />
					{t.downloadTemplateBtn}
				</button>
			</div>

			<div>
				<label for="imp-period" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.periodTitleLabel} *
				</label>
				<select
					id="imp-period"
					name="periodId"
					required
					bind:value={importPeriodId}
					class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
				>
					{#each data.periods as p (p.id)}
						<option value={p.id}>{p.title} ({p.academicYear})</option>
					{/each}
				</select>
			</div>

			<div>
				<label for="imp-file" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.csvFileLabel}
				</label>
				<input
					id="imp-file"
					name="csvFile"
					type="file"
					accept=".csv,text/csv"
					class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
				/>
			</div>

			<div>
				<label for="imp-text" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.csvPasteLabel}
				</label>
				<textarea
					id="imp-text"
					name="csvText"
					rows="4"
					bind:value={importCsvText}
					placeholder="nisn,nama_lengkap,tanggal_lahir,kelas,rata_rata,status"
					class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
				></textarea>
			</div>

			<div class="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
				<button
					type="button"
					onclick={() => (importModalOpen = false)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
				>
					{common.cancel}
				</button>
				<button
					type="submit"
					disabled={isImportingCsv}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer disabled:opacity-50"
				>
					{isImportingCsv ? common.loading : t.importCsvBtn}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Create / Edit Period Modal -->
{#if periodModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (periodModalOpen = false)}
		></div>

		<form
			method="POST"
			action={editingPeriodId ? '?/updatePeriod' : '?/createPeriod'}
			use:enhance={() => {
				isSavingPeriod = true;
				return async ({ result, update }) => {
					isSavingPeriod = false;
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						periodModalOpen = false;
					} else if (result.type === 'failure') {
						const msg = (result.data as { error?: string } | undefined)?.error;
						toast.error(msg || common.error);
					}
				};
			}}
			class="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			{#if editingPeriodId}
				<input type="hidden" name="periodId" value={editingPeriodId} />
			{/if}

			<div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
				<h2 class="text-sm font-bold text-slate-900 dark:text-white">
					{editingPeriodId ? t.editPeriodTitle : t.createPeriodTitle}
				</h2>
				<button
					type="button"
					onclick={() => (periodModalOpen = false)}
					aria-label={common.close}
					class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="pr-title" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.periodTitleLabel} *
					</label>
					<input
						id="pr-title"
						name="title"
						type="text"
						required
						bind:value={prTitle}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="pr-year" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.academicYearLabel} *
					</label>
					<input
						id="pr-year"
						name="academicYear"
						type="text"
						required
						bind:value={prAcademicYear}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="pr-release" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.releaseAtLabel} *
					</label>
					<input
						id="pr-release"
						name="releaseAt"
						type="datetime-local"
						required
						bind:value={prReleaseAt}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="pr-prefix" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.letterPrefixLabel}
					</label>
					<input
						id="pr-prefix"
						name="letterNumberPrefix"
						type="text"
						bind:value={prLetterPrefix}
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="pr-school" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.schoolNameLabel}
					</label>
					<input
						id="pr-school"
						name="schoolName"
						type="text"
						bind:value={prSchoolName}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="pr-city" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.issueCityLabel}
					</label>
					<input
						id="pr-city"
						name="issueCity"
						type="text"
						bind:value={prIssueCity}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="pr-principal" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.principalNameLabel}
					</label>
					<input
						id="pr-principal"
						name="principalName"
						type="text"
						bind:value={prPrincipalName}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="pr-nip" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.principalNipLabel}
					</label>
					<input
						id="pr-nip"
						name="principalNip"
						type="text"
						bind:value={prPrincipalNip}
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="pr-issuedate" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.issueDateLabel}
					</label>
					<input
						id="pr-issuedate"
						name="issueDate"
						type="date"
						bind:value={prIssueDate}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>
			</div>

			<div>
				<label for="pr-address" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.schoolAddressLabel}
				</label>
				<input
					id="pr-address"
					name="schoolAddress"
					type="text"
					bind:value={prSchoolAddress}
					class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
				/>
			</div>

			<div>
				<label for="pr-note" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.announcementNoteLabel}
				</label>
				<textarea
					id="pr-note"
					name="announcementNote"
					rows="2"
					bind:value={prNote}
					class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
				></textarea>
			</div>

			<div class="flex flex-wrap items-center gap-4 text-xs">
				<label class="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
					<input type="checkbox" name="isActive" bind:checked={prIsActive} class="rounded border-slate-300" />
					<span>{t.periodActiveToggle}</span>
				</label>
				<label class="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
					<input type="checkbox" name="isPublished" bind:checked={prIsPublished} class="rounded border-slate-300" />
					<span>{t.periodPublishToggle}</span>
				</label>
			</div>

			<div class="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
				<button
					type="button"
					onclick={() => (periodModalOpen = false)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
				>
					{common.cancel}
				</button>
				<button
					type="submit"
					disabled={isSavingPeriod}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer disabled:opacity-50"
				>
					{isSavingPeriod ? common.saving : common.save}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Delete Student Confirm -->
{#if deleteStudentTarget}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (deleteStudentTarget = null)}
		></div>
		<form
			method="POST"
			action="?/deleteStudent"
			use:enhance={() => {
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						deleteStudentTarget = null;
					}
				};
			}}
			class="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			<input type="hidden" name="studentId" value={deleteStudentTarget.id} />
			<h3 class="text-sm font-bold text-slate-900 dark:text-white">{t.confirmDeleteStudentTitle}</h3>
			<p class="text-xs text-slate-600 dark:text-slate-300">
				{deleteStudentTarget.fullName} ({deleteStudentTarget.nisn})
			</p>
			<div class="flex justify-end gap-2">
				<button
					type="button"
					onclick={() => (deleteStudentTarget = null)}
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

<!-- Delete Period Confirm -->
{#if deletePeriodTarget}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (deletePeriodTarget = null)}
		></div>
		<form
			method="POST"
			action="?/deletePeriod"
			use:enhance={() => {
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						deletePeriodTarget = null;
					}
				};
			}}
			class="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			<input type="hidden" name="periodId" value={deletePeriodTarget.id} />
			<h3 class="text-sm font-bold text-slate-900 dark:text-white">{t.confirmDeletePeriodTitle}</h3>
			<p class="text-xs text-slate-600 dark:text-slate-300">{deletePeriodTarget.title}</p>
			<div class="flex justify-end gap-2">
				<button
					type="button"
					onclick={() => (deletePeriodTarget = null)}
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
