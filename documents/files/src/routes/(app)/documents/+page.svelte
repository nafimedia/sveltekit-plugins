<script lang="ts">
	import {
		BookOpen,
		Plus,
		Search,
		Download,
		Trash,
		ExternalLink,
		ShieldCheck,
		FileCheck,
		FileText,
		RotateCw,
		Eye,
		X,
		PenLine,
		Printer,
		Calendar
	} from '@lucide/svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import {
		type DocumentItemType,
		getCategoryShortName,
		formatDateTime
	} from '$lib/components/documents/documentUtils';
	import DocumentCreateModal from '$lib/components/documents/DocumentCreateModal.svelte';
	import DocumentRevisionModal from '$lib/components/documents/DocumentRevisionModal.svelte';
	import DocumentDetailDrawer from '$lib/components/documents/DocumentDetailDrawer.svelte';
	import type { PageData } from './$types';


	let { data }: { data: PageData } = $props();

	// Local Filter State
	let search = $state('');
	let categoryFilter = $state('all');
	let accessFilter = $state('all');
	let statusFilter = $state('all');
	let yearFilter = $state('all');

	const totalAllYears = $derived(
		(data.archiveYears || []).reduce((acc, item) => acc + item.count, 0)
	);

	$effect.pre(() => {
		search = data.filters?.search || '';
		categoryFilter = data.filters?.categoryId || 'all';
		accessFilter = data.filters?.accessLevel || 'all';
		statusFilter = data.filters?.status || 'all';
		yearFilter = data.filters?.year || 'all';
	});

	function applyFilters() {
		const query = new URLSearchParams();
		if (search.trim()) query.set('search', search.trim());
		if (categoryFilter !== 'all') query.set('categoryId', categoryFilter);
		if (accessFilter !== 'all') query.set('accessLevel', accessFilter);
		if (statusFilter !== 'all') query.set('status', statusFilter);
		if (yearFilter !== 'all') query.set('year', yearFilter);
		const qStr = query.toString();
		goto(`/documents${qStr ? `?${qStr}` : ''}`, { keepFocus: true, noScroll: true });
	}

	function selectYear(yr: string) {
		yearFilter = yr;
		applyFilters();
	}

	function resetFilters() {
		search = '';
		categoryFilter = 'all';
		accessFilter = 'all';
		statusFilter = 'all';
		yearFilter = 'all';
		goto('/documents', { keepFocus: true, noScroll: true });
	}

	// Modals State
	let isCreateModalOpen = $state(false);
	let isDetailDrawerOpen = $state(false);
	let isRevisionModalOpen = $state(false);
	let isDeleteModalOpen = $state(false);
	let isSubmitting = $state(false);
	let isExporting = $state(false);

	let selectedDoc = $state<DocumentItemType | null>(null);
	let docToDeleteId = $state<string | null>(null);

	function openDetailDrawer(doc: DocumentItemType) {
		selectedDoc = doc;
		isDetailDrawerOpen = true;
	}

	function closeDetailDrawer() {
		isDetailDrawerOpen = false;
		selectedDoc = null;
	}

	function openRevisionModal(doc: DocumentItemType) {
		selectedDoc = doc;
		isRevisionModalOpen = true;
	}

	function confirmDelete(id: string) {
		docToDeleteId = id;
		isDeleteModalOpen = true;
	}

	async function executeDelete() {
		if (!docToDeleteId) return;
		isSubmitting = true;
		const formData = new FormData();
		formData.append('id', docToDeleteId);

		try {
			const res = await fetch('?/delete', { method: 'POST', body: formData });
			const result = await res.json();
			if (result.type === 'success') {
				toast.success('Dokumen berhasil dihapus.');
				isDeleteModalOpen = false;
				docToDeleteId = null;
				if (isDetailDrawerOpen) isDetailDrawerOpen = false;
				await invalidateAll();
			} else {
				toast.error(result.data?.error || 'Gagal menghapus dokumen.');
			}
		} catch (err: unknown) {
			toast.error((err as Error).message || 'Terjadi kesalahan sistem.');
		} finally {
			isSubmitting = false;
		}
	}

	async function handleExportCsv() {
		isExporting = true;
		try {
			const res = await fetch('?/exportCsv', { method: 'POST' });
			const result = await res.json();
			if (result.type === 'success' && result.data?.csv) {
				const blob = new Blob([result.data.csv], { type: 'text/csv;charset=utf-8;' });
				const url = URL.createObjectURL(blob);
				const link = document.createElement('a');
				link.href = url;
				link.download = `rekap-dokumen-sop-ti-${new Date().toISOString().split('T')[0]}.csv`;
				document.body.appendChild(link);
				link.click();
				document.body.removeChild(link);
				URL.revokeObjectURL(url);
				toast.success('Daftar dokumen berhasil diekspor.');
			} else {
				toast.error(result.data?.error || 'Gagal mengekspor data.');
			}
		} catch (err: unknown) {
			toast.error((err as Error).message || 'Terjadi kesalahan.');
		} finally {
			isExporting = false;
		}
	}

</script>

<svelte:head>
	<title>{i18n.t.documents.title} - UNU Purwokerto</title>
</svelte:head>

<div class="space-y-5">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
		<div class="flex items-center gap-2.5">
			<div class="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50">
				<BookOpen class="w-4.5 h-4.5" />
			</div>
			<div>
				<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
					{i18n.t.documents.title}
				</h1>
			</div>
		</div>

		<div class="flex items-center flex-wrap gap-1.5 sm:gap-2 w-full sm:w-auto">
			<a
				href="/sop"
				target="_blank"
				class="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors shadow-2xs"
			>
				<ExternalLink class="w-3.5 h-3.5 text-slate-400" />
				<span>Portal Publik</span>
			</a>

			<button
				type="button"
				onclick={handleExportCsv}
				disabled={isExporting}
				class="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
			>
				<Download class="w-3.5 h-3.5 text-slate-400" />
				<span>{i18n.t.documents.exportCsv}</span>
			</button>

			<a
				href="/documents/new"
				class="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-2xs"
			>
				<PenLine class="w-3.5 h-3.5" />
				<span>Buat Dokumen</span>
			</a>

			<button
				type="button"
				onclick={() => (isCreateModalOpen = true)}
				class="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all shadow-2xs cursor-pointer"
			>
				<Plus class="w-3.5 h-3.5" />
				<span>Upload Berkas</span>
			</button>
		</div>
	</div>

	<!-- KPI Summary Cards -->
	<div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
		<!-- Total Documents -->
		<div class="p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex items-center gap-2 sm:gap-2.5">
			<div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900/50">
				<BookOpen class="w-3.5 h-3.5 sm:w-4 sm:h-4" />
			</div>
			<div class="min-w-0">
				<p class="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
					{i18n.t.documents.totalDocuments}
				</p>
				<p class="text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
					{data.summary?.totalDocuments || 0}
				</p>
			</div>
		</div>

		<!-- Operational SOPs -->
		<div class="p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex items-center gap-2 sm:gap-2.5">
			<div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-100 dark:border-emerald-900/50">
				<FileCheck class="w-3.5 h-3.5 sm:w-4 sm:h-4" />
			</div>
			<div class="min-w-0">
				<p class="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
					{i18n.t.documents.totalSop}
				</p>
				<p class="text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
					{data.summary?.totalSop || 0}
				</p>
			</div>
		</div>

		<!-- InfoSec Policies -->
		<div class="p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex items-center gap-2 sm:gap-2.5">
			<div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-100 dark:border-blue-900/50">
				<ShieldCheck class="w-3.5 h-3.5 sm:w-4 sm:h-4" />
			</div>
			<div class="min-w-0">
				<p class="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
					{i18n.t.documents.totalInfosec}
				</p>
				<p class="text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
					{data.summary?.totalInfosec || 0}
				</p>
			</div>
		</div>

		<!-- Annual Review Needed -->
		<div class="p-2.5 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex items-center gap-2 sm:gap-2.5">
			<div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-100 dark:border-amber-900/50">
				<RotateCw class="w-3.5 h-3.5 sm:w-4 sm:h-4" />
			</div>
			<div class="min-w-0">
				<p class="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
					{i18n.t.documents.needsReview}
				</p>
				<p class="text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
					{data.summary?.needsReviewCount || 0}
				</p>
			</div>
		</div>
	</div>

	<!-- Navigasi Tab Arsip Tahunan (Yearly Archive Tabs) -->
	<div class="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-b border-slate-200 dark:border-slate-800">
		<button
			type="button"
			onclick={() => selectYear('all')}
			class="px-3 py-1.5 rounded-lg font-medium transition-all shrink-0 cursor-pointer flex items-center gap-1.5 {yearFilter === 'all' ? 'bg-indigo-600 text-white shadow-2xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
		>
			<span>Semua Arsip</span>
			<span class="text-[10px] px-1.5 py-0.2 rounded-full {yearFilter === 'all' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">
				{totalAllYears}
			</span>
		</button>
		{#each (data.archiveYears || []) as y (y.year)}
			<button
				type="button"
				onclick={() => selectYear(String(y.year))}
				class="px-3 py-1.5 rounded-lg font-medium transition-all shrink-0 cursor-pointer flex items-center gap-1.5 {yearFilter === String(y.year) ? 'bg-indigo-600 text-white shadow-2xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
			>
				<span>Tahun {y.year}</span>
				{#if y.year === 2026}
					<span class="text-[9px] px-1 py-0.2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold uppercase tracking-wider">Aktif</span>
				{/if}
				<span class="text-[10px] px-1.5 py-0.2 rounded-full {yearFilter === String(y.year) ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">
					{y.count}
				</span>
			</button>
		{/each}
	</div>

	<!-- Filter & Search Toolbar -->
	<div class="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs space-y-2">
		<div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-6 gap-2">
			<!-- Search Input -->
			<div class="relative col-span-2 lg:col-span-2">
				<Search class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
				<input
					type="text"
					bind:value={search}
					onkeydown={(e) => e.key === 'Enter' && applyFilters()}
					placeholder={i18n.t.documents.searchPlaceholder}
					class="w-full pl-8.5 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
				/>
			</div>

			<!-- Year Filter -->
			<div class="col-span-1">
				<select
					bind:value={yearFilter}
					onchange={applyFilters}
					class="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 truncate"
				>
					<option value="all">Semua Tahun</option>
					{#each (data.archiveYears || []) as y (y.year)}
						<option value={String(y.year)}>Tahun {y.year} ({y.count})</option>
					{/each}
				</select>
			</div>

			<!-- Category Filter -->
			<div class="col-span-1">
				<select
					bind:value={categoryFilter}
					onchange={applyFilters}
					class="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 truncate"
				>
					<option value="all">{i18n.t.documents.allCategories}</option>
					{#each data.categories as cat (cat.id)}
						<option value={cat.id}>{cat.name}</option>
					{/each}
				</select>
			</div>

			<!-- Access Level Filter -->
			<div class="col-span-1">
				<select
					bind:value={accessFilter}
					onchange={applyFilters}
					class="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 truncate"
				>
					<option value="all">{i18n.t.documents.allAccess}</option>
					<option value="public">{i18n.t.documents.accessPublic}</option>
					<option value="internal">{i18n.t.documents.accessInternal}</option>
					<option value="restricted">{i18n.t.documents.accessRestricted}</option>
				</select>
			</div>

			<!-- Status Filter & Actions -->
			<div class="col-span-1 flex items-center gap-1.5">
				<select
					bind:value={statusFilter}
					onchange={applyFilters}
					class="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 truncate"
				>
					<option value="all">{i18n.t.documents.allStatus}</option>
					<option value="effective">{i18n.t.documents.statusEffective}</option>
					<option value="draft">{i18n.t.documents.statusDraft}</option>
					<option value="under_review">{i18n.t.documents.statusUnderReview}</option>
					<option value="archived">{i18n.t.documents.statusArchived}</option>
				</select>

				{#if search || categoryFilter !== 'all' || accessFilter !== 'all' || statusFilter !== 'all' || yearFilter !== 'all'}
					<button
						type="button"
						onclick={resetFilters}
						class="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
						title="Reset Filter"
					>
						<X class="w-3.5 h-3.5" />
					</button>
				{/if}
			</div>
		</div>
	</div>

	<!-- Documents Table & Mobile Card List -->
	<div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs overflow-hidden">
		<!-- Desktop Table View (md and up) -->
		<div class="hidden md:block w-full overflow-x-auto">
			<table class="w-full table-fixed text-left border-collapse text-xs">
				<thead>
					<tr class="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
						<th class="py-2.5 px-2 w-9 text-center text-slate-400 font-medium">No</th>
						<th class="py-2.5 px-3 w-auto">Judul & No. Dokumen</th>
						<th class="py-2.5 px-1.5 w-13 text-center">Tahun</th>
						<th class="py-2.5 px-2 w-22 text-center">Kategori</th>
						<th class="py-2.5 px-1.5 w-12 text-center">Versi</th>
						<th class="py-2.5 px-2 w-18 text-center">Akses</th>
						<th class="py-2.5 px-2 w-22 text-center">Tgl Berlaku</th>
						<th class="py-2.5 px-1.5 w-12 text-center">Unduh</th>
						<th class="py-2.5 px-2 w-36 text-center">{i18n.t.common.actions}</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-200 dark:divide-slate-800">
					{#if !data.documents || data.documents.length === 0}
						<tr>
							<td colspan="9" class="py-10 text-center text-slate-500 dark:text-slate-400">
								<BookOpen class="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-1.5" />
								<p class="font-medium text-xs">{i18n.t.documents.noDocuments}</p>
							</td>
						</tr>
					{:else}
						{#each data.documents as doc, idx (doc.id)}
							{@const docYear = doc.effectiveDate ? new Date(doc.effectiveDate).getFullYear() : null}
							<tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
								<!-- No -->
								<td class="py-2 px-2 text-center text-slate-400 font-medium text-xs truncate">
									{idx + 1 + ((data.pagination?.page || 1) - 1) * (data.pagination?.limit || 15)}
								</td>

								<!-- Title & Doc Number -->
								<td class="py-2 px-3 overflow-hidden">
									<div class="flex flex-col justify-center min-w-0">
										<button
											type="button"
											onclick={() => openDetailDrawer(doc as unknown as DocumentItemType)}
											title={doc.title}
											class="truncate block w-full text-left font-semibold text-xs text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer leading-tight"
										>
											{doc.title}
										</button>
										{#if doc.documentNumber}
											<span class="text-[10px] font-mono text-slate-400 truncate block w-full leading-tight mt-0.5" title={doc.documentNumber}>
												{doc.documentNumber}
											</span>
										{/if}
									</div>
								</td>

								<!-- Tahun Arsip -->
								<td class="py-2 px-1.5 text-center truncate">
									{#if docYear}
										<span class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border {docYear === 2026 ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'}">
											{docYear}
										</span>
									{:else}
										<span class="text-[10px] text-slate-400">-</span>
									{/if}
								</td>

								<!-- Category -->
								<td class="py-2 px-2 text-center truncate">
									<span
										class="inline-block max-w-full truncate px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
										title={doc.categoryName || 'Umum'}
									>
										{getCategoryShortName(doc.categoryName)}
									</span>
								</td>

								<!-- Version -->
								<td class="py-2 px-1.5 text-center truncate">
									<span class="px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900/60">
										{doc.version}
									</span>
								</td>

								<!-- Access Level -->
								<td class="py-2 px-2 text-center">
									{#if doc.accessLevel === 'public'}
										<span
											class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60 inline-block"
											title={i18n.t.documents.accessPublic}
										>
											Publik
										</span>
									{:else if doc.accessLevel === 'internal'}
										<span
											class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60 inline-block"
											title={i18n.t.documents.accessInternal}
										>
											Internal
										</span>
									{:else}
										<span
											class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60 inline-block"
											title={i18n.t.documents.accessRestricted}
										>
											Rahasia
										</span>
									{/if}
								</td>

								<!-- Effective Date -->
								<td class="py-2 px-2 text-center text-[11px] text-slate-600 dark:text-slate-400 truncate">
									{formatDateTime(doc.effectiveDate)}
								</td>

								<!-- Download Count -->
								<td class="py-2 px-1.5 text-center text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
									{doc.downloadCount}x
								</td>

								<!-- Actions -->
								<td class="py-2 px-2 text-center">
									<div class="inline-flex items-center justify-center gap-1">
										<a
											href="/documents/{doc.id}/edit"
											class="p-1 rounded text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
											title="Edit Naskah Dokumen (Editor)"
										>
											<PenLine class="w-3.5 h-3.5" />
										</a>

										<a
											href="/documents/{doc.id}/print"
											target="_blank"
											class="p-1 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
											title="Cetak Dokumen A4 / Ekspor PDF"
										>
											<Printer class="w-3.5 h-3.5" />
										</a>

										<button
											type="button"
											onclick={() => openDetailDrawer(doc as unknown as DocumentItemType)}
											class="p-1 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
											title="Lihat Detail & Riwayat"
										>
											<Eye class="w-3.5 h-3.5" />
										</button>

										<button
											type="button"
											onclick={() => openRevisionModal(doc as unknown as DocumentItemType)}
											class="p-1 rounded text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
											title={i18n.t.documents.bumpVersion}
										>
											<RotateCw class="w-3.5 h-3.5" />
										</button>

										<button
											type="button"
											onclick={() => confirmDelete(doc.id)}
											class="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
											title={i18n.t.common.delete}
										>
											<Trash class="w-3.5 h-3.5" />
										</button>
									</div>
								</td>
							</tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>

		<!-- Mobile Card List View (below md) -->
		<div class="block md:hidden divide-y divide-slate-200 dark:divide-slate-800">
			{#if !data.documents || data.documents.length === 0}
				<div class="py-10 text-center text-slate-500 dark:text-slate-400">
					<BookOpen class="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-1.5" />
					<p class="font-medium text-xs">{i18n.t.documents.noDocuments}</p>
				</div>
			{:else}
				{#each data.documents as doc, idx (doc.id)}
					{@const docYear = doc.effectiveDate ? new Date(doc.effectiveDate).getFullYear() : null}
					<div class="p-3 space-y-2 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
						<!-- Top Badges Row -->
						<div class="flex items-center justify-between gap-1.5">
							<div class="flex items-center gap-1.5 flex-wrap min-w-0">
								<span class="text-[11px] font-mono font-bold text-slate-400">
									#{idx + 1 + ((data.pagination?.page || 1) - 1) * (data.pagination?.limit || 15)}
								</span>
								{#if docYear}
									<span class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border {docYear === 2026 ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'}">
										{docYear}
									</span>
								{/if}
								<span class="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 truncate max-w-32">
									{getCategoryShortName(doc.categoryName)}
								</span>
								<span class="px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900/60">
									{doc.version}
								</span>
							</div>

							<!-- Access Level Badge -->
							<div class="shrink-0">
								{#if doc.accessLevel === 'public'}
									<span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60" title={i18n.t.documents.accessPublic}>
										Publik
									</span>
								{:else if doc.accessLevel === 'internal'}
									<span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60" title={i18n.t.documents.accessInternal}>
										Internal
									</span>
								{:else}
									<span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60" title={i18n.t.documents.accessRestricted}>
										Rahasia
									</span>
								{/if}
							</div>
						</div>

						<!-- Document Title & Number -->
						<div>
							<button
								type="button"
								onclick={() => openDetailDrawer(doc as unknown as DocumentItemType)}
								class="text-left font-semibold text-xs text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors leading-snug cursor-pointer line-clamp-2"
							>
								{doc.title}
							</button>
							{#if doc.documentNumber}
								<p class="text-[11px] font-mono text-slate-400 mt-0.5 truncate" title={doc.documentNumber}>
									{doc.documentNumber}
								</p>
							{/if}
						</div>

						<!-- Metadata & Actions Row -->
						<div class="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
							<div class="flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">
								<span class="flex items-center gap-1">
									<Calendar class="w-3 h-3 text-slate-400" />
									{formatDateTime(doc.effectiveDate)}
								</span>
								<span class="flex items-center gap-1">
									<Download class="w-3 h-3 text-slate-400" />
									{doc.downloadCount}x
								</span>
							</div>

							<!-- Action Buttons -->
							<div class="flex items-center gap-1 shrink-0">
								<a
									href="/documents/{doc.id}/edit"
									class="p-1 rounded text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
									title="Edit"
								>
									<PenLine class="w-3.5 h-3.5" />
								</a>
								<a
									href="/documents/{doc.id}/print"
									target="_blank"
									class="p-1 rounded text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
									title="Cetak"
								>
									<Printer class="w-3.5 h-3.5" />
								</a>
								<button
									type="button"
									onclick={() => openDetailDrawer(doc as unknown as DocumentItemType)}
									class="p-1 rounded text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
									title="Detail"
								>
									<Eye class="w-3.5 h-3.5" />
								</button>
								<button
									type="button"
									onclick={() => openRevisionModal(doc as unknown as DocumentItemType)}
									class="p-1 rounded text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
									title={i18n.t.documents.bumpVersion}
								>
									<RotateCw class="w-3.5 h-3.5" />
								</button>
								<button
									type="button"
									onclick={() => confirmDelete(doc.id)}
									class="p-1 rounded text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
									title={i18n.t.common.delete}
								>
									<Trash class="w-3.5 h-3.5" />
								</button>
							</div>
						</div>
					</div>
				{/each}
			{/if}
		</div>

		<!-- Pagination Footer -->
		{#if data.pagination && data.pagination.totalPages > 1}
			<div class="flex flex-col sm:flex-row items-center justify-between gap-2 px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
				<p class="text-[11px] text-slate-500">
					Halaman {data.pagination.page} dari {data.pagination.totalPages} ({data.pagination.total} dokumen)
				</p>
				<div class="flex items-center gap-1">
					<button
						type="button"
						disabled={data.pagination.page <= 1}
						onclick={() => {
							const query = new URLSearchParams(window.location.search);
							query.set('page', String(data.pagination.page - 1));
							goto(`?${query.toString()}`);
						}}
						class="cursor-pointer px-2 py-0.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
					>
						Sebelumnya
					</button>

					{#each Array.from({ length: data.pagination.totalPages }, (_, i) => i + 1) as p}
						<button
							type="button"
							onclick={() => {
								const query = new URLSearchParams(window.location.search);
								query.set('page', String(p));
								goto(`?${query.toString()}`);
							}}
							class="cursor-pointer w-6 h-6 flex items-center justify-center text-xs font-semibold rounded transition-colors {data.pagination.page === p
								? 'bg-indigo-600 text-white shadow-2xs'
								: 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}"
						>
							{p}
						</button>
					{/each}

					<button
						type="button"
						disabled={data.pagination.page >= data.pagination.totalPages}
						onclick={() => {
							const query = new URLSearchParams(window.location.search);
							query.set('page', String(data.pagination.page + 1));
							goto(`?${query.toString()}`);
						}}
						class="cursor-pointer px-2 py-0.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
					>
						Selanjutnya
					</button>
				</div>
			</div>
		{/if}
	</div>
</div>

<!-- Modal Tambah Dokumen Baru -->
<!-- Modals & Drawers -->
<DocumentCreateModal
	bind:open={isCreateModalOpen}
	categories={data.categories}
/>

<DocumentRevisionModal
	bind:open={isRevisionModalOpen}
	bind:selectedDoc
	onSuccess={() => {
		if (isDetailDrawerOpen) isDetailDrawerOpen = false;
	}}
/>

<DocumentDetailDrawer
	bind:open={isDetailDrawerOpen}
	bind:selectedDoc
	onBumpVersion={(doc) => openRevisionModal(doc)}
	onDelete={(id) => confirmDelete(id)}
	onClose={closeDetailDrawer}
/>

<!-- Confirm Delete Modal -->
<ConfirmModal
	open={isDeleteModalOpen}
	title={i18n.t.common.delete}
	message={i18n.t.documents.deleteConfirm}
	confirmText={i18n.t.common.delete}
	cancelText={i18n.t.common.cancel}
	isDestructive={true}
	onConfirm={executeDelete}
	onCancel={() => {
		isDeleteModalOpen = false;
		docToDeleteId = null;
	}}
/>
