<script lang="ts">
	import type { PageData } from './$types';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { i18n } from '$lib/stores/i18n.svelte';
	import TablePagination from '$lib/components/ui/TablePagination.svelte';
	import type { LibraryBook } from '$lib/server/db/schema';
	import {
		Library,
		BookOpen,
		Search,
		FileText,
		Eye,
		X
	} from '@lucide/svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const t = $derived(i18n.t.library);
	const common = $derived(i18n.t.common);
	const tenantName = $derived(
		(page.data as { tenant?: { name?: string } })?.tenant?.name || 'Portal Sekolah'
	);

	let searchQuery = $state('');
	let filterCategory = $state('all');
	let filterBookType = $state('all');
	let detailBook = $state<LibraryBook | null>(null);

	$effect.pre(() => {
		searchQuery = data.filters.search || '';
		filterCategory = data.filters.category || 'all';
		filterBookType = data.filters.bookType || 'all';
	});

	function buildQuery(overrides: Record<string, string | number> = {}): string {
		const params = new URLSearchParams();
		const qSearch = overrides.search !== undefined ? String(overrides.search) : searchQuery.trim();
		const qCat = overrides.category !== undefined ? String(overrides.category) : filterCategory;
		const qType = overrides.bookType !== undefined ? String(overrides.bookType) : filterBookType;
		const qPage = overrides.page !== undefined ? Number(overrides.page) : data.pagination.page;
		const qLimit = overrides.limit !== undefined ? Number(overrides.limit) : data.pagination.limit;

		if (qSearch) params.set('search', qSearch);
		if (qCat && qCat !== 'all') params.set('category', qCat);
		if (qType && qType !== 'all') params.set('bookType', qType);
		if (qPage > 1) params.set('page', String(qPage));
		if (qLimit !== 12) params.set('limit', String(qLimit));

		const qs = params.toString();
		return qs ? `?${qs}` : '';
	}

	function applyFilters(e?: Event) {
		e?.preventDefault();
		goto(`/perpustakaan${buildQuery({ page: 1 })}`);
	}

	function typeBadgeClass(bookType: string): string {
		if (bookType === 'ebook') return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400';
		if (bookType === 'both') return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
		return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
	}

	function typeLabel(bookType: string): string {
		const map = t.bookTypes as Record<string, string>;
		return map[bookType] || bookType;
	}
</script>

<svelte:head>
	<title>{t.portalTitle} — {tenantName}</title>
</svelte:head>

<div class="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4 sm:px-6 lg:px-8">
	<div class="max-w-6xl mx-auto space-y-6">
		<!-- Header Banner -->
		<div
			class="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm"
		>
			<div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
				<div class="flex items-start gap-3.5">
					<div
						class="w-11 h-11 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0"
					>
						<Library class="w-6 h-6" />
					</div>
					<div>
						<span
							class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 mb-1.5"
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

				<!-- Real Summary Chips -->
				<div class="grid grid-cols-3 gap-2.5 shrink-0 text-center">
					<div class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
						<p class="text-base font-bold text-slate-900 dark:text-white">{data.stats.totalTitles}</p>
						<p class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
							{t.statTitles}
						</p>
					</div>
					<div class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
						<p class="text-base font-bold text-indigo-600 dark:text-indigo-400">{data.stats.totalEbooks}</p>
						<p class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
							{t.statEbooks}
						</p>
					</div>
					<div class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
						<p class="text-base font-bold text-emerald-600 dark:text-emerald-400">
							{data.stats.totalAvailableCopies}
						</p>
						<p class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
							{t.statAvailable}
						</p>
					</div>
				</div>
			</div>
		</div>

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
					placeholder={t.searchPublicPlaceholder}
					class="w-full py-1.5 pl-8 pr-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
				/>
			</div>

			<select
				bind:value={filterCategory}
				onchange={() => applyFilters()}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
			>
				<option value="all">{t.allCategories}</option>
				{#each data.categories as cat (cat)}
					<option value={cat}>{cat}</option>
				{/each}
			</select>

			<select
				bind:value={filterBookType}
				onchange={() => applyFilters()}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
			>
				<option value="all">{t.allTypes}</option>
				<option value="physical">{t.bookTypes.physical}</option>
				<option value="ebook">{t.bookTypes.ebook}</option>
				<option value="both">{t.bookTypes.both}</option>
			</select>

			<button
				type="submit"
				class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer"
			>
				{common.filter}
			</button>
		</form>

		<!-- Catalog Grid -->
		{#if data.books.length === 0}
			<div
				class="p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-2"
			>
				<BookOpen class="w-9 h-9 text-slate-400 dark:text-slate-500 mx-auto" />
				<p class="text-xs font-semibold text-slate-700 dark:text-slate-200">{common.noData}</p>
				<p class="text-[11px] text-slate-500 dark:text-slate-400">{t.emptyPublicHint}</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
				{#each data.books as book (book.id)}
					<div
						class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col justify-between gap-3"
					>
						<div class="flex items-start gap-3">
							{#if book.coverUrl}
								<img
									src={book.coverUrl}
									alt={book.title}
									class="w-16 h-22 object-cover rounded-lg border border-slate-200 dark:border-slate-800 shrink-0"
								/>
							{:else}
								<div
									class="w-16 h-22 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0"
								>
									<BookOpen class="w-6 h-6" />
								</div>
							{/if}

							<div class="min-w-0 flex-1 space-y-1">
								<div class="flex flex-wrap items-center gap-1.5">
									<span class="px-2 py-0.5 rounded-full text-[10px] font-medium {typeBadgeClass(book.bookType)}">
										{typeLabel(book.bookType)}
									</span>
									<span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
										{book.category}
									</span>
								</div>
								<h2 class="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
									{book.title}
								</h2>
								<p class="text-[11px] text-slate-600 dark:text-slate-300 truncate">
									{book.author}
								</p>
								<p class="text-[11px] font-mono text-slate-400 dark:text-slate-500">
									{book.bookCode}
								</p>
							</div>
						</div>

						<div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px]">
							<div class="text-slate-500 dark:text-slate-400">
								{#if book.bookType === 'ebook'}
									<span class="text-indigo-600 dark:text-indigo-400 font-medium">{t.digitalPdfReady}</span>
								{:else}
									<span>
										{t.availableShort}: <strong class="text-slate-800 dark:text-slate-200">{book.availableCopies}</strong>/{book.totalCopies}
									</span>
								{/if}
							</div>

							<div class="flex items-center gap-1.5">
								{#if book.ebookUrl}
									<a
										href={book.ebookUrl}
										target="_blank"
										rel="noopener noreferrer"
										class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
									>
										<FileText class="w-3 h-3" />
										{t.readEbookBtn}
									</a>
								{/if}
								<button
									type="button"
									onclick={() => (detailBook = book)}
									class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
								>
									<Eye class="w-3 h-3" />
									{t.detailBtn}
								</button>
							</div>
						</div>
					</div>
				{/each}
			</div>

			<div class="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
				<TablePagination
					totalItems={data.pagination.total}
					currentPage={data.pagination.page}
					pageSize={data.pagination.limit}
					pageSizeOptions={[12, 24, 48]}
					onPageChange={(nextPage) => goto(`/perpustakaan${buildQuery({ page: nextPage })}`)}
					onPageSizeChange={(nextLimit) =>
						goto(`/perpustakaan${buildQuery({ page: 1, limit: nextLimit })}`)}
				/>
			</div>
		{/if}
	</div>
</div>

<!-- Book Detail Modal -->
{#if detailBook}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (detailBook = null)}
		></div>

		<div
			class="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			<div class="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
				<div>
					<p class="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">{detailBook.bookCode}</p>
					<h2 class="text-sm font-bold text-slate-900 dark:text-white">{detailBook.title}</h2>
					<p class="text-xs text-slate-500 dark:text-slate-400">{detailBook.author}</p>
				</div>
				<button
					type="button"
					onclick={() => (detailBook = null)}
					aria-label={common.close}
					class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="grid grid-cols-2 gap-3 text-xs">
				<div>
					<span class="text-[11px] text-slate-500 dark:text-slate-400">{t.categoryLabel}</span>
					<p class="font-medium text-slate-900 dark:text-white">{detailBook.category}</p>
				</div>
				<div>
					<span class="text-[11px] text-slate-500 dark:text-slate-400">{t.publisherLabel}</span>
					<p class="font-medium text-slate-900 dark:text-white">
						{detailBook.publisher || '-'} {detailBook.publishYear ? `(${detailBook.publishYear})` : ''}
					</p>
				</div>
				<div>
					<span class="text-[11px] text-slate-500 dark:text-slate-400">ISBN</span>
					<p class="font-mono font-medium text-slate-900 dark:text-white">{detailBook.isbn || '-'}</p>
				</div>
				<div>
					<span class="text-[11px] text-slate-500 dark:text-slate-400">{t.shelfLocationLabel}</span>
					<p class="font-medium text-slate-900 dark:text-white">{detailBook.shelfLocation || '-'}</p>
				</div>
			</div>

			{#if detailBook.description}
				<div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-300">
					{detailBook.description}
				</div>
			{/if}

			<div class="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
				{#if detailBook.ebookUrl}
					<a
						href={detailBook.ebookUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm"
					>
						<FileText class="w-3.5 h-3.5" />
						{t.readEbookBtn}
					</a>
				{/if}
				<button
					type="button"
					onclick={() => (detailBook = null)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
				>
					{common.close}
				</button>
			</div>
		</div>
	</div>
{/if}
