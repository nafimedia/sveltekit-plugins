<script lang="ts">
	import {
		BookOpen,
		Search,
		Download,
		ShieldCheck,
		Eye,
		X
	} from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import type { PageData } from './$types';

	interface DocItem {
		id: string;
		title: string;
		documentNumber: string | null;
		version: string;
		authorDepartment: string;
		effectiveDate: string | Date | null;
		fileUrl: string | null;
		fileSize: string | null;
		fileType: string;
		downloadCount: number;
		changelog: string | null;
		tags: string[] | null;
		categoryName: string | null;
		categoryIcon: string | null;
		categorySlug: string | null;
	}

	let { data }: { data: PageData } = $props();

	let searchVal = $state('');
	let categoryVal = $state('all');
	let yearVal = $state('all');
	let selectedDoc = $state<DocItem | null>(null);
	let isDownloading = $state(false);

	const totalAllYears = $derived(
		(data.archiveYears || []).reduce((acc: number, item: { count: number }) => acc + item.count, 0)
	);

	$effect.pre(() => {
		searchVal = data.filters?.search || '';
		categoryVal = data.filters?.categoryId || 'all';
		yearVal = data.filters?.year || 'all';
	});

	function handleSearch() {
		const query = new URLSearchParams(window.location.search);
		if (searchVal.trim()) query.set('search', searchVal.trim());
		else query.delete('search');

		if (categoryVal !== 'all') query.set('categoryId', categoryVal);
		else query.delete('categoryId');

		if (yearVal !== 'all') query.set('year', yearVal);
		else query.delete('year');

		query.set('page', '1');
		goto(`?${query.toString()}`, { keepFocus: true });
	}

	function selectCategory(id: string) {
		categoryVal = id;
		handleSearch();
	}

	function selectYear(yr: string) {
		yearVal = yr;
		handleSearch();
	}

	async function downloadDoc(doc: DocItem) {
		isDownloading = true;
		const formData = new FormData();
		formData.append('docId', doc.id);

		try {
			const res = await fetch('?/download', {
				method: 'POST',
				body: formData
			});
			const result = await res.json();
			if (result.type === 'success' && result.data?.fileUrl) {
				toast.success(i18n.t.common.saved || 'Mengunduh berkas...');
				window.open(result.data.fileUrl, '_blank');
			} else {
				// Fallback to direct url if provided
				if (doc.fileUrl) {
					window.open(doc.fileUrl, '_blank');
				} else {
					toast.error('Berkas dokumen sedang disiapkan oleh administrator.');
				}
			}
		} catch {
			if (doc.fileUrl) {
				window.open(doc.fileUrl, '_blank');
			} else {
				toast.error('Terjadi kesalahan unduhan');
			}
		} finally {
			isDownloading = false;
		}
	}
</script>

<svelte:head>
	<title>{i18n.t.documents.publicPortalTitle} - UPTSI UNU Purwokerto</title>
	<meta name="description" content={i18n.t.documents.publicPortalSubtitle} />
</svelte:head>

<div class="min-h-screen bg-slate-50/50 dark:bg-slate-950/50 py-12 px-4 sm:px-6 lg:px-8">
	<div class="max-w-6xl mx-auto space-y-10">
		<!-- Hero Section -->
		<div class="text-center space-y-4 max-w-3xl mx-auto">
			<div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 text-xs font-semibold">
				<ShieldCheck class="w-4 h-4" />
				<span>Pusat Regulasi & Standarisasi Layanan TI</span>
			</div>

			<h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
				{i18n.t.documents.publicPortalTitle}
			</h1>

			<p class="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
				{i18n.t.documents.publicPortalSubtitle}
			</p>

			<!-- Search Bar -->
			<div class="pt-2 max-w-xl mx-auto">
				<div class="relative">
					<Search class="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
					<input
						type="text"
						bind:value={searchVal}
						placeholder={i18n.t.documents.searchPlaceholder}
						onkeydown={(e) => e.key === 'Enter' && handleSearch()}
						class="w-full pl-11 pr-24 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
					/>
					<button
						type="button"
						onclick={handleSearch}
						class="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
					>
						Cari
					</button>
				</div>
			</div>
		</div>

		<!-- Year Archive Filter Tabs -->
		<div class="flex flex-wrap items-center justify-center gap-1.5 pt-2">
			<button
				type="button"
				onclick={() => selectYear('all')}
				class="cursor-pointer px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 {yearVal === 'all' ? 'bg-indigo-600 text-white shadow-2xs' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'}"
			>
				<span>Semua Tahun</span>
				<span class="text-[10px] px-1.5 py-0.2 rounded-full {yearVal === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">
					{totalAllYears}
				</span>
			</button>

			{#if data.archiveYears}
				{#each data.archiveYears as y (y.year)}
					<button
						type="button"
						onclick={() => selectYear(String(y.year))}
						class="cursor-pointer px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 {yearVal === String(y.year) ? 'bg-indigo-600 text-white shadow-2xs' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'}"
					>
						<span>Tahun {y.year}</span>
						{#if y.year === 2026}
							<span class="text-[9px] px-1 py-0.2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold uppercase tracking-wider">Aktif</span>
						{/if}
						<span class="text-[10px] px-1.5 py-0.2 rounded-full {yearVal === String(y.year) ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">
							{y.count}
						</span>
					</button>
				{/each}
			{/if}
		</div>

		<!-- Category Filter Pills -->
		<div class="flex flex-wrap items-center justify-center gap-2">
			<button
				type="button"
				onclick={() => selectCategory('all')}
				class="cursor-pointer px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all {categoryVal === 'all' ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900 shadow-xs' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'}"
			>
				{i18n.t.documents.allCategories}
			</button>

			{#if data.categories}
				{#each data.categories as cat (cat.id)}
					<button
						type="button"
						onclick={() => selectCategory(cat.id)}
						class="cursor-pointer px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all {categoryVal === cat.id ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900 shadow-xs' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'}"
					>
						{cat.name}
					</button>
				{/each}
			{/if}
		</div>

		<!-- Documents Grid -->
		{#if !data.documents || data.documents.length === 0}
			<div class="p-12 text-center rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm max-w-lg mx-auto">
				<BookOpen class="w-10 h-10 text-slate-400 mx-auto mb-3" />
				<h3 class="text-base font-bold text-slate-900 dark:text-white">
					{i18n.t.documents.noDocuments}
				</h3>
				<p class="text-xs text-slate-500 mt-1">
					Tidak ada dokumen atau SOP yang sesuai dengan pencarian Anda saat ini.
				</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
				{#each data.documents as doc (doc.id)}
					{@const docYear = doc.effectiveDate ? new Date(doc.effectiveDate).getFullYear() : null}
					<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
						<div>
							<div class="flex items-center justify-between gap-2 mb-3">
								<span class="px-2.5 py-0.5 text-[11px] font-semibold rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/50">
									{doc.categoryName || 'Regulasi'}
								</span>
								<div class="flex items-center gap-1.5">
									{#if docYear}
										<span class="px-2 py-0.5 text-[10px] font-mono font-bold rounded border {docYear === 2026 ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800' : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'}">
											{docYear}
										</span>
									{/if}
									<span class="px-2 py-0.5 text-xs font-mono font-bold rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
										{doc.version}
									</span>
								</div>
							</div>

							<h3 class="text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 mb-2">
								{doc.title}
							</h3>

							<div class="space-y-1 text-xs text-slate-500 dark:text-slate-400 mb-4">
								{#if doc.documentNumber}
									<p class="font-mono text-[11px]">SK: {doc.documentNumber}</p>
								{/if}
								<p>Penyusun: <strong class="text-slate-700 dark:text-slate-300">{doc.authorDepartment}</strong></p>
								{#if doc.fileSize}
									<p>Ukuran: {doc.fileSize}</p>
								{/if}
							</div>
						</div>

						<div class="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
							<button
								type="button"
								onclick={() => (selectedDoc = doc)}
								class="cursor-pointer inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600"
							>
								<Eye class="w-3.5 h-3.5" />
								<span>Detail</span>
							</button>

							<button
								type="button"
								disabled={isDownloading}
								onclick={() => downloadDoc(doc)}
								class="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-xs"
							>
								<Download class="w-3.5 h-3.5" />
								<span>{i18n.t.documents.downloadPdf}</span>
							</button>
						</div>
					</div>
				{/each}
			</div>

			<!-- Pagination -->
			{#if data.pagination && data.pagination.totalPages > 1}
				<div class="flex items-center justify-between pt-4">
					<p class="text-xs text-slate-500">
						Halaman {data.pagination.page} dari {data.pagination.totalPages} ({data.pagination.total} dokumen)
					</p>
					<div class="flex items-center gap-2">
						<button
							type="button"
							disabled={data.pagination.page <= 1}
							onclick={() => {
								const query = new URLSearchParams(window.location.search);
								query.set('page', String(data.pagination.page - 1));
								goto(`?${query.toString()}`);
							}}
							class="cursor-pointer px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-50"
						>
							Sebelumnya
						</button>
						<button
							type="button"
							disabled={data.pagination.page >= data.pagination.totalPages}
							onclick={() => {
								const query = new URLSearchParams(window.location.search);
								query.set('page', String(data.pagination.page + 1));
								goto(`?${query.toString()}`);
							}}
							class="cursor-pointer px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-50"
						>
							Selanjutnya
						</button>
					</div>
				</div>
			{/if}
		{/if}
	</div>
</div>

<!-- MODAL DETAIL DOKUMEN -->
{#if selectedDoc}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
		<div class="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
			<div class="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
				<div>
					<span class="px-2 py-0.5 text-[11px] font-semibold rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-mono">
						{selectedDoc.version}
					</span>
					<h3 class="text-base font-bold text-slate-900 dark:text-white mt-1">
						{selectedDoc.title}
					</h3>
				</div>
				<button
					type="button"
					onclick={() => (selectedDoc = null)}
					class="p-1 rounded-lg text-slate-400 hover:text-slate-600"
				>
					<X class="w-5 h-5" />
				</button>
			</div>

			<div class="space-y-2 text-xs text-slate-600 dark:text-slate-300">
				{#if selectedDoc.documentNumber}
					<p><strong class="text-slate-700 dark:text-slate-200">Nomor Dokumen/SK:</strong> {selectedDoc.documentNumber}</p>
				{/if}
				<p><strong class="text-slate-700 dark:text-slate-200">Departemen Penyusun:</strong> {selectedDoc.authorDepartment}</p>
				<p><strong class="text-slate-700 dark:text-slate-200">Kategori:</strong> {selectedDoc.categoryName}</p>
				<p><strong class="text-slate-700 dark:text-slate-200">Total Unduhan:</strong> {selectedDoc.downloadCount} kali</p>

				{#if selectedDoc.changelog}
					<div class="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
						<strong class="block text-slate-900 dark:text-white mb-1">Riwayat Revisi:</strong>
						<pre class="text-[11px] text-slate-600 dark:text-slate-400 whitespace-pre-wrap font-sans">{selectedDoc.changelog}</pre>
					</div>
				{/if}
			</div>

			<div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
				<button
					type="button"
					onclick={() => (selectedDoc = null)}
					class="cursor-pointer px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold"
				>
					Tutup
				</button>
				<button
					type="button"
					onclick={() => {
						const doc = selectedDoc;
						selectedDoc = null;
						if (doc) downloadDoc(doc);
					}}
					class="cursor-pointer px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
				>
					{i18n.t.documents.downloadPdf}
				</button>
			</div>
		</div>
	</div>
{/if}
