<script lang="ts">
	import type { PageData } from './$types';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import TablePagination from '$lib/components/ui/TablePagination.svelte';
	import type { LibraryBook } from '$lib/server/db/schema';
	import type { LibraryLoanWithBook } from '$lib/server/services/library.service';
	import {
		Library,
		BookOpen,
		FileText,
		ArrowLeftRight,
		TriangleAlert,
		Search,
		Download,
		ExternalLink,
		Plus,
		PenLine,
		Trash,
		Upload,
		RotateCcw,
		MessageCircle,
		Globe,
		X
	} from '@lucide/svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const t = $derived(i18n.t.library);
	const common = $derived(i18n.t.common);

	const activeTab = $derived.by(() => {
		const tabParam = page.url.searchParams.get('tab');
		if (tabParam === 'loans') return 'loans';
		if (tabParam === 'portal') return 'portal';
		return 'books';
	});

	const publicPortalHref = '/perpustakaan';
	const currentOrigin = $derived(page.url.origin);
	const tenantName = $derived(
		(page.data as { tenant?: { name?: string } })?.tenant?.name || 'Perpustakaan Sekolah'
	);
	const isLibraryHomeEnabled = $derived(data.portalConfig?.landingPath === '/perpustakaan');
	const mappedSubdomains = $derived(data.portalConfig?.librarySubdomains || []);
	let newSubdomainInput = $state('');

	// Filter state
	let bookSearch = $state('');
	let filterCategory = $state('all');
	let filterBookType = $state('all');
	let loanSearch = $state('');
	let filterLoanStatus = $state('all');

	$effect.pre(() => {
		bookSearch = data.filters.bookSearch || '';
		filterCategory = data.filters.category || 'all';
		filterBookType = data.filters.bookType || 'all';
		loanSearch = data.filters.loanSearch || '';
		filterLoanStatus = data.filters.loanStatus || 'all';
	});

	// Book Modal state
	let bookModalOpen = $state(false);
	let editingBookId = $state<string | null>(null);
	let bkCode = $state('');
	let bkIsbn = $state('');
	let bkTitle = $state('');
	let bkAuthor = $state('');
	let bkPublisher = $state('');
	let bkYear = $state('');
	let bkCategory = $state('Pelajaran');
	let bkType = $state<'physical' | 'ebook' | 'both'>('physical');
	let bkShelf = $state('');
	let bkCopies = $state(1);
	let bkCoverUrl = $state('');
	let bkEbookUrl = $state('');
	let bkDesc = $state('');
	let bkPublic = $state(true);
	let uploadingKind = $state<'cover' | 'ebook' | null>(null);
	let isSavingBook = $state(false);
	let deleteBookTarget = $state<LibraryBook | null>(null);

	function openCreateBookModal() {
		editingBookId = null;
		bkCode = '';
		bkIsbn = '';
		bkTitle = '';
		bkAuthor = '';
		bkPublisher = '';
		bkYear = String(new Date().getFullYear());
		bkCategory = 'Pelajaran';
		bkType = 'physical';
		bkShelf = '';
		bkCopies = 3;
		bkCoverUrl = '';
		bkEbookUrl = '';
		bkDesc = '';
		bkPublic = true;
		bookModalOpen = true;
	}

	function openEditBookModal(b: LibraryBook) {
		editingBookId = b.id;
		bkCode = b.bookCode;
		bkIsbn = b.isbn || '';
		bkTitle = b.title;
		bkAuthor = b.author;
		bkPublisher = b.publisher || '';
		bkYear = b.publishYear ? String(b.publishYear) : '';
		bkCategory = b.category;
		bkType = b.bookType;
		bkShelf = b.shelfLocation || '';
		bkCopies = b.totalCopies;
		bkCoverUrl = b.coverUrl || '';
		bkEbookUrl = b.ebookUrl || '';
		bkDesc = b.description || '';
		bkPublic = b.isPublic;
		bookModalOpen = true;
	}

	async function uploadBookFile(kind: 'cover' | 'ebook', event: Event) {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		uploadingKind = kind;
		try {
			const fd = new FormData();
			fd.append('kind', kind);
			fd.append('file', file);

			const res = await fetch('/api/v1/library/upload', {
				method: 'POST',
				body: fd
			});
			const payload = await res.json();
			if (!res.ok || !payload.success) {
				toast.error(payload.error || common.error);
			} else if (payload.url) {
				if (kind === 'cover') bkCoverUrl = payload.url;
				else bkEbookUrl = payload.url;
				toast.success(t.uploadSuccess);
			}
		} catch {
			toast.error(common.error);
		} finally {
			uploadingKind = null;
			input.value = '';
		}
	}

	// Loan Modal state
	let loanModalOpen = $state(false);
	let lnBookId = $state('');
	let lnBorrowerName = $state('');
	let lnBorrowerId = $state('');
	let lnBorrowerClass = $state('');
	let lnBorrowerPhone = $state('');
	let lnBorrowedAt = $state(new Date().toISOString().slice(0, 10));
	let lnDueDate = $state(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
	let lnNotes = $state('');
	let isSavingLoan = $state(false);
	let deleteLoanTarget = $state<LibraryLoanWithBook | null>(null);

	function openCreateLoanModal() {
		lnBookId = data.loanableBooks[0]?.id || '';
		lnBorrowerName = '';
		lnBorrowerId = '';
		lnBorrowerClass = '';
		lnBorrowerPhone = '';
		lnBorrowedAt = new Date().toISOString().slice(0, 10);
		lnDueDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
		lnNotes = '';
		loanModalOpen = true;
	}

	function normalizeWaPhone(raw: string | null): string {
		const digits = (raw || '').replace(/\D/g, '');
		if (!digits) return '';
		if (digits.startsWith('0')) return `62${digits.slice(1)}`;
		if (digits.startsWith('8')) return `62${digits}`;
		return digits;
	}

	function buildLoanReminderWaUrl(loan: LibraryLoanWithBook): string {
		const phone = normalizeWaPhone(loan.borrowerPhone);
		if (phone.length < 8) return '';
		const lines = [
			`Halo *${loan.borrowerName}*,`,
			'',
			loan.isOverdue
				? `Pengingat: buku perpustakaan *${loan.bookTitle}* (${loan.loanCode}) sudah melewati batas pengembalian (${loan.dueDate}, terlambat ${loan.overdueDays} hari). Mohon segera dikembalikan ke perpustakaan.`
				: `Informasi peminjaman buku perpustakaan *${loan.bookTitle}* (${loan.loanCode}), batas pengembalian pada tanggal *${loan.dueDate}*.`,
			'',
			`— Perpustakaan *${tenantName}*`
		];
		return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
	}

	function buildBooksQuery(overrides: Record<string, string | number> = {}): string {
		const params = new URLSearchParams();
		const qSearch = overrides.bookSearch !== undefined ? String(overrides.bookSearch) : bookSearch.trim();
		const qCat = overrides.category !== undefined ? String(overrides.category) : filterCategory;
		const qType = overrides.bookType !== undefined ? String(overrides.bookType) : filterBookType;
		const qPage = overrides.bookPage !== undefined ? Number(overrides.bookPage) : data.bookPagination.page;
		const qLimit = overrides.bookLimit !== undefined ? Number(overrides.bookLimit) : data.bookPagination.limit;

		if (qSearch) params.set('bookSearch', qSearch);
		if (qCat && qCat !== 'all') params.set('category', qCat);
		if (qType && qType !== 'all') params.set('bookType', qType);
		if (qPage > 1) params.set('bookPage', String(qPage));
		if (qLimit !== 20) params.set('bookLimit', String(qLimit));

		const qs = params.toString();
		return qs ? `?${qs}` : '';
	}

	function buildLoansQuery(overrides: Record<string, string | number> = {}): string {
		const params = new URLSearchParams();
		params.set('tab', 'loans');
		const qSearch = overrides.loanSearch !== undefined ? String(overrides.loanSearch) : loanSearch.trim();
		const qStatus = overrides.loanStatus !== undefined ? String(overrides.loanStatus) : filterLoanStatus;
		const qPage = overrides.loanPage !== undefined ? Number(overrides.loanPage) : data.loanPagination.page;
		const qLimit = overrides.loanLimit !== undefined ? Number(overrides.loanLimit) : data.loanPagination.limit;

		if (qSearch) params.set('loanSearch', qSearch);
		if (qStatus && qStatus !== 'all') params.set('loanStatus', qStatus);
		if (qPage > 1) params.set('loanPage', String(qPage));
		if (qLimit !== 20) params.set('loanLimit', String(qLimit));

		return `?${params.toString()}`;
	}

	function switchTab(tab: 'books' | 'loans' | 'portal') {
		if (tab === 'books') goto('/admin/library');
		else goto(`/admin/library?tab=${tab}`);
	}

	function bookTypeLabel(val: string): string {
		const map = t.bookTypes as Record<string, string>;
		return map[val] || val;
	}

	function loanStatusBadge(loan: LibraryLoanWithBook): string {
		if (loan.status === 'returned') return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
		if (loan.status === 'lost') return 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
		if (loan.isOverdue) return 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
		return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
	}

	function loanStatusText(loan: LibraryLoanWithBook): string {
		if (loan.status === 'borrowed' && loan.isOverdue) {
			return `${t.overdueBadge} (${loan.overdueDays}h)`;
		}
		const map = t.loanStatuses as Record<string, string>;
		return map[loan.status] || loan.status;
	}
</script>

<svelte:head>
	<title>{t.adminTitle}</title>
</svelte:head>

<div class="space-y-5">
	<!-- Top Title Bar -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-2.5">
			<div
				class="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0"
			>
				<Library class="w-5 h-5" />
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
				{t.openPublicBtn}
			</a>
			<a
				href={`/admin/library/export?type=${activeTab === 'loans' ? 'loans' : 'books'}`}
				class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
			>
				<Download class="w-3.5 h-3.5" />
				{t.exportCsvBtn}
			</a>
			{#if activeTab === 'loans'}
				<button
					type="button"
					onclick={openCreateLoanModal}
					class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer"
				>
					<Plus class="w-3.5 h-3.5" />
					{t.addLoanBtn}
				</button>
			{:else}
				<button
					type="button"
					onclick={openCreateBookModal}
					class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer"
				>
					<Plus class="w-3.5 h-3.5" />
					{t.addBookBtn}
				</button>
			{/if}
		</div>
	</div>

	<!-- KPI Cards -->
	<div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiTitles}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.totalTitles}
				</p>
			</div>
			<div class="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
				<BookOpen class="w-4 h-4" />
			</div>
		</div>

		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiEbooks}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.totalEbooks}
				</p>
			</div>
			<div class="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
				<FileText class="w-4 h-4" />
			</div>
		</div>

		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiActiveLoans}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.activeLoans}
				</p>
			</div>
			<div class="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
				<ArrowLeftRight class="w-4 h-4" />
			</div>
		</div>

		<div
			class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between gap-3"
		>
			<div>
				<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
					{t.kpiOverdue}
				</p>
				<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
					{data.kpi.overdueLoans}
				</p>
			</div>
			<div class="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
				<TriangleAlert class="w-4 h-4" />
			</div>
		</div>
	</div>

	<!-- Tabs Bar -->
	<div class="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
		<button
			type="button"
			onclick={() => switchTab('books')}
			class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer {activeTab === 'books'
				? 'bg-indigo-600 text-white shadow-sm'
				: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
		>
			<BookOpen class="w-3.5 h-3.5" />
			{t.tabBooks}
			<span
				class="text-[10px] px-1.5 py-0.5 rounded-full {activeTab === 'books'
					? 'bg-white/20 text-white'
					: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			>
				{data.kpi.totalTitles}
			</span>
		</button>

		<button
			type="button"
			onclick={() => switchTab('loans')}
			class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer {activeTab === 'loans'
				? 'bg-indigo-600 text-white shadow-sm'
				: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
		>
			<ArrowLeftRight class="w-3.5 h-3.5" />
			{t.tabLoans}
			<span
				class="text-[10px] px-1.5 py-0.5 rounded-full {activeTab === 'loans'
					? 'bg-white/20 text-white'
					: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}"
			>
				{data.kpi.activeLoans}
			</span>
		</button>

		<button
			type="button"
			onclick={() => switchTab('portal')}
			class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer {activeTab === 'portal'
				? 'bg-indigo-600 text-white shadow-sm'
				: 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}"
		>
			<Globe class="w-3.5 h-3.5" />
			{t.tabPortal}
		</button>
	</div>

	{#if activeTab === 'books'}
		<!-- Books Filter Bar -->
		<form
			onsubmit={(e) => {
				e.preventDefault();
				goto(`/admin/library${buildBooksQuery({ bookPage: 1 })}`);
			}}
			class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-wrap items-center gap-2.5"
		>
			<div class="relative flex-1 min-w-50">
				<Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
				<input
					type="text"
					bind:value={bookSearch}
					placeholder={t.searchAdminBookPlaceholder}
					class="w-full py-1.5 pl-8 pr-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
				/>
			</div>

			<select
				bind:value={filterCategory}
				onchange={() => goto(`/admin/library${buildBooksQuery({ bookPage: 1 })}`)}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
			>
				<option value="all">{t.allCategories}</option>
				{#each data.availableCategories as cat (cat)}
					<option value={cat}>{cat}</option>
				{/each}
			</select>

			<select
				bind:value={filterBookType}
				onchange={() => goto(`/admin/library${buildBooksQuery({ bookPage: 1 })}`)}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
			>
				<option value="all">{t.allTypes}</option>
				<option value="physical">{t.bookTypes.physical}</option>
				<option value="ebook">{t.bookTypes.ebook}</option>
				<option value="both">{t.bookTypes.both}</option>
			</select>

			<button
				type="submit"
				class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer"
			>
				{common.filter}
			</button>
		</form>

		<!-- Books Single-Line Table -->
		<div
			class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden"
		>
			{#if data.books.length === 0}
				<div class="p-10 text-center space-y-2">
					<BookOpen class="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
					<p class="text-xs font-medium text-slate-600 dark:text-slate-300">{common.noData}</p>
					<p class="text-[11px] text-slate-500 dark:text-slate-400">{t.emptyBooksHint}</p>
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
									{t.bookCodeLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">
									{t.bookTitleLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">
									{t.authorLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.categoryLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.typeLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.stockColLabel}
								</th>
								<th class="text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{common.actions}
								</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-200 dark:divide-slate-800">
							{#each data.books as bk, idx (bk.id)}
								{@const rowNum = (data.bookPagination.page - 1) * data.bookPagination.limit + idx + 1}
								<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
									<td class="w-12 text-center text-xs text-slate-400 dark:text-slate-500 font-medium py-2.5 px-3">
										{rowNum}
									</td>
									<td class="text-xs font-mono whitespace-nowrap text-indigo-600 dark:text-indigo-400 font-semibold py-2.5 px-3">
										{bk.bookCode}
									</td>
									<td class="text-xs font-medium text-slate-900 dark:text-white py-2.5 px-3 whitespace-nowrap max-w-55 truncate">
										{bk.title}
									</td>
									<td class="text-xs text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap max-w-45 truncate">
										{bk.author}
									</td>
									<td class="text-xs text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap">
										{bk.category}
									</td>
									<td class="text-xs py-2.5 px-3 whitespace-nowrap">
										<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
											{bookTypeLabel(bk.bookType)}
										</span>
									</td>
									<td class="text-xs font-mono text-slate-700 dark:text-slate-200 py-2.5 px-3 whitespace-nowrap">
										{bk.bookType === 'ebook' ? 'PDF' : `${bk.availableCopies}/${bk.totalCopies}`}
									</td>
									<td class="text-right py-2.5 px-3 whitespace-nowrap">
										<div class="inline-flex items-center gap-1">
											{#if bk.ebookUrl}
												<a
													href={bk.ebookUrl}
													target="_blank"
													rel="noopener noreferrer"
													aria-label={t.readEbookBtn}
													class="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10"
												>
													<FileText class="w-3.5 h-3.5" />
												</a>
											{/if}
											<button
												type="button"
												onclick={() => openEditBookModal(bk)}
												aria-label={common.edit}
												class="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
											>
												<PenLine class="w-3.5 h-3.5" />
											</button>
											<button
												type="button"
												onclick={() => (deleteBookTarget = bk)}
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

				<div class="p-3 border-t border-slate-200 dark:border-slate-800">
					<TablePagination
						totalItems={data.bookPagination.total}
						currentPage={data.bookPagination.page}
						pageSize={data.bookPagination.limit}
						onPageChange={(nextPage) => goto(`/admin/library${buildBooksQuery({ bookPage: nextPage })}`)}
						onPageSizeChange={(nextLimit) =>
							goto(`/admin/library${buildBooksQuery({ bookPage: 1, bookLimit: nextLimit })}`)}
					/>
				</div>
			{/if}
		</div>
	{:else if activeTab === 'loans'}
		<!-- Loans Filter Bar -->
		<form
			onsubmit={(e) => {
				e.preventDefault();
				goto(`/admin/library${buildLoansQuery({ loanPage: 1 })}`);
			}}
			class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-wrap items-center gap-2.5"
		>
			<div class="relative flex-1 min-w-50">
				<Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
				<input
					type="text"
					bind:value={loanSearch}
					placeholder={t.searchLoanPlaceholder}
					class="w-full py-1.5 pl-8 pr-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
				/>
			</div>

			<select
				bind:value={filterLoanStatus}
				onchange={() => goto(`/admin/library${buildLoansQuery({ loanPage: 1 })}`)}
				class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
			>
				<option value="all">{t.allStatuses}</option>
				<option value="borrowed">{t.loanStatuses.borrowed}</option>
				<option value="overdue">{t.overdueBadge}</option>
				<option value="returned">{t.loanStatuses.returned}</option>
				<option value="lost">{t.loanStatuses.lost}</option>
			</select>

			<button
				type="submit"
				class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer"
			>
				{common.filter}
			</button>
		</form>

		<!-- Loans Table -->
		<div
			class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden"
		>
			{#if data.loans.length === 0}
				<div class="p-10 text-center space-y-2">
					<ArrowLeftRight class="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
					<p class="text-xs font-medium text-slate-600 dark:text-slate-300">{common.noData}</p>
					<p class="text-[11px] text-slate-500 dark:text-slate-400">{t.emptyLoansHint}</p>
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
									{t.loanCodeLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">
									{t.bookTitleLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">
									{t.borrowerNameLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.borrowerClassLabel}
								</th>
								<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 whitespace-nowrap">
									{t.dueDateLabel}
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
							{#each data.loans as ln, idx (ln.id)}
								{@const rowNum = (data.loanPagination.page - 1) * data.loanPagination.limit + idx + 1}
								<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
									<td class="w-12 text-center text-xs text-slate-400 dark:text-slate-500 font-medium py-2.5 px-3">
										{rowNum}
									</td>
									<td class="text-xs font-mono whitespace-nowrap text-indigo-600 dark:text-indigo-400 font-semibold py-2.5 px-3">
										{ln.loanCode}
									</td>
									<td class="text-xs font-medium text-slate-900 dark:text-white py-2.5 px-3 whitespace-nowrap max-w-50 truncate">
										{ln.bookTitle}
									</td>
									<td class="text-xs text-slate-700 dark:text-slate-200 py-2.5 px-3 whitespace-nowrap max-w-45 truncate">
										{ln.borrowerName}
									</td>
									<td class="text-xs text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap">
										{ln.borrowerClass || '-'}
									</td>
									<td class="text-xs font-mono text-slate-600 dark:text-slate-300 py-2.5 px-3 whitespace-nowrap">
										{ln.dueDate}
									</td>
									<td class="text-xs py-2.5 px-3 whitespace-nowrap">
										<span class="px-2 py-0.5 rounded-full text-[11px] font-medium {loanStatusBadge(ln)}">
											{loanStatusText(ln)}
										</span>
									</td>
									<td class="text-right py-2.5 px-3 whitespace-nowrap">
										<div class="inline-flex items-center gap-1">
											{#if ln.status === 'borrowed'}
												<form
													method="POST"
													action="?/returnLoan"
													use:enhance={() => {
														return async ({ result, update }) => {
															await update();
															if (result.type === 'success') toast.success(common.saved);
														};
													}}
												>
													<input type="hidden" name="loanId" value={ln.id} />
													<button
														type="submit"
														title={t.returnBookBtn}
														aria-label={t.returnBookBtn}
														class="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
													>
														<RotateCcw class="w-3.5 h-3.5" />
													</button>
												</form>
											{/if}
											{#if buildLoanReminderWaUrl(ln)}
												<a
													href={buildLoanReminderWaUrl(ln)}
													target="_blank"
													rel="noopener noreferrer"
													title={t.sendWaReminder}
													aria-label={t.sendWaReminder}
													class="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
												>
													<MessageCircle class="w-3.5 h-3.5" />
												</a>
											{/if}
											<button
												type="button"
												onclick={() => (deleteLoanTarget = ln)}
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

				<div class="p-3 border-t border-slate-200 dark:border-slate-800">
					<TablePagination
						totalItems={data.loanPagination.total}
						currentPage={data.loanPagination.page}
						pageSize={data.loanPagination.limit}
						onPageChange={(nextPage) => goto(`/admin/library${buildLoansQuery({ loanPage: nextPage })}`)}
						onPageSizeChange={(nextLimit) =>
							goto(`/admin/library${buildLoansQuery({ loanPage: 1, loanLimit: nextLimit })}`)}
					/>
				</div>
			{/if}
		</div>
	{:else}
		<!-- Portal Routing Card -->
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
								class="px-2 py-0.5 rounded-full text-[11px] font-medium {isLibraryHomeEnabled
									? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
									: 'bg-slate-500/10 text-slate-600 dark:text-slate-400'}"
							>
								{isLibraryHomeEnabled ? t.tenantHomeEnabled : t.tenantHomeDefault}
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
					<input type="hidden" name="useLibraryAsHome" value={isLibraryHomeEnabled ? 'false' : 'true'} />
					<button
						type="submit"
						class="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer {isLibraryHomeEnabled
							? 'border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
							: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'}"
					>
						{isLibraryHomeEnabled ? t.disableLibHome : t.enableLibHome}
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
									action="?/removeLibraryDomainRoute"
									use:enhance={() => {
										return async ({ result, update }) => {
											await update();
											if (result.type === 'success') toast.success(common.saved);
										};
									}}
									class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
								>
									<input type="hidden" name="domain" value={hostName} />
									<span>{hostName} → /perpustakaan</span>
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
					action="?/addLibraryDomainRoute"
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
	{/if}
</div>

<!-- Create / Edit Book Modal -->
{#if bookModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (bookModalOpen = false)}
		></div>

		<form
			method="POST"
			action={editingBookId ? '?/updateBook' : '?/createBook'}
			use:enhance={() => {
				isSavingBook = true;
				return async ({ result, update }) => {
					isSavingBook = false;
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						bookModalOpen = false;
					} else if (result.type === 'failure') {
						const msg = (result.data as { error?: string } | undefined)?.error;
						toast.error(msg || common.error);
					}
				};
			}}
			class="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			{#if editingBookId}
				<input type="hidden" name="bookId" value={editingBookId} />
			{/if}

			<div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
				<h2 class="text-sm font-bold text-slate-900 dark:text-white">
					{editingBookId ? t.editBookTitle : t.createBookTitle}
				</h2>
				<button
					type="button"
					onclick={() => (bookModalOpen = false)}
					aria-label={common.close}
					class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="bk-title" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.bookTitleLabel} *
					</label>
					<input
						id="bk-title"
						name="title"
						type="text"
						required
						bind:value={bkTitle}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="bk-author" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.authorLabel} *
					</label>
					<input
						id="bk-author"
						name="author"
						type="text"
						required
						bind:value={bkAuthor}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="bk-code" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.bookCodeLabel} ({t.autoCodeHint})
					</label>
					<input
						id="bk-code"
						name="bookCode"
						type="text"
						bind:value={bkCode}
						placeholder="BK-2026-0001"
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="bk-isbn" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						ISBN
					</label>
					<input
						id="bk-isbn"
						name="isbn"
						type="text"
						bind:value={bkIsbn}
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="bk-cat" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.categoryLabel} *
					</label>
					<input
						id="bk-cat"
						name="category"
						type="text"
						required
						bind:value={bkCategory}
						placeholder="Pelajaran, Fiksi, Referensi, Kitab"
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="bk-type" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.typeLabel} *
					</label>
					<select
						id="bk-type"
						name="bookType"
						bind:value={bkType}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					>
						<option value="physical">{t.bookTypes.physical}</option>
						<option value="ebook">{t.bookTypes.ebook}</option>
						<option value="both">{t.bookTypes.both}</option>
					</select>
				</div>

				<div>
					<label for="bk-pub" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.publisherLabel}
					</label>
					<input
						id="bk-pub"
						name="publisher"
						type="text"
						bind:value={bkPublisher}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="bk-year" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.publishYearLabel}
					</label>
					<input
						id="bk-year"
						name="publishYear"
						type="number"
						bind:value={bkYear}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="bk-shelf" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.shelfLocationLabel}
					</label>
					<input
						id="bk-shelf"
						name="shelfLocation"
						type="text"
						bind:value={bkShelf}
						placeholder="Rak A-02"
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="bk-copies" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.totalCopiesLabel}
					</label>
					<input
						id="bk-copies"
						name="totalCopies"
						type="number"
						min="0"
						bind:value={bkCopies}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>
			</div>

			<!-- Cover & E-Book PDF Upload -->
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="bk-cover-url" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.coverLabel}
					</label>
					<div class="flex items-center gap-2">
						<input
							id="bk-cover-url"
							name="coverUrl"
							type="text"
							bind:value={bkCoverUrl}
							placeholder="URL sampul atau unggah..."
							class="flex-1 py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
						/>
						<label
							class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer shrink-0"
						>
							<Upload class="w-3.5 h-3.5" />
							{uploadingKind === 'cover' ? '...' : t.uploadBtn}
							<input
								type="file"
								accept="image/jpeg,image/png,image/webp"
								class="sr-only"
								disabled={uploadingKind !== null}
								onchange={(e) => uploadBookFile('cover', e)}
							/>
						</label>
					</div>
				</div>

				<div>
					<label for="bk-ebook-url" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.ebookPdfLabel}
					</label>
					<div class="flex items-center gap-2">
						<input
							id="bk-ebook-url"
							name="ebookUrl"
							type="text"
							bind:value={bkEbookUrl}
							placeholder="URL PDF atau unggah..."
							class="flex-1 py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
						/>
						<label
							class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer shrink-0"
						>
							<Upload class="w-3.5 h-3.5" />
							{uploadingKind === 'ebook' ? '...' : t.uploadBtn}
							<input
								type="file"
								accept=".pdf,application/pdf"
								class="sr-only"
								disabled={uploadingKind !== null}
								onchange={(e) => uploadBookFile('ebook', e)}
							/>
						</label>
					</div>
				</div>
			</div>

			<div>
				<label for="bk-desc" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.descriptionLabel}
				</label>
				<textarea
					id="bk-desc"
					name="description"
					rows="2"
					bind:value={bkDesc}
					class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
				></textarea>
			</div>

			<label class="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
				<input type="checkbox" name="isPublic" bind:checked={bkPublic} class="rounded border-slate-300" />
				<span>{t.showInPublicCatalog}</span>
			</label>

			<div class="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
				<button
					type="button"
					onclick={() => (bookModalOpen = false)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
				>
					{common.cancel}
				</button>
				<button
					type="submit"
					disabled={isSavingBook}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer disabled:opacity-50"
				>
					{isSavingBook ? common.saving : common.save}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Create Loan Modal -->
{#if loanModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (loanModalOpen = false)}
		></div>

		<form
			method="POST"
			action="?/createLoan"
			use:enhance={() => {
				isSavingLoan = true;
				return async ({ result, update }) => {
					isSavingLoan = false;
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						loanModalOpen = false;
					} else if (result.type === 'failure') {
						const msg = (result.data as { error?: string } | undefined)?.error;
						toast.error(msg || common.error);
					}
				};
			}}
			class="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			<div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
				<h2 class="text-sm font-bold text-slate-900 dark:text-white">{t.createLoanTitle}</h2>
				<button
					type="button"
					onclick={() => (loanModalOpen = false)}
					aria-label={common.close}
					class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div>
				<label for="ln-book" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.bookTitleLabel} *
				</label>
				<select
					id="ln-book"
					name="bookId"
					required
					bind:value={lnBookId}
					class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
				>
					{#each data.loanableBooks as b (b.id)}
						<option value={b.id}>{b.title} ({b.bookCode} - {b.availableCopies} tersedia)</option>
					{/each}
				</select>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="ln-name" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.borrowerNameLabel} *
					</label>
					<input
						id="ln-name"
						name="borrowerName"
						type="text"
						required
						bind:value={lnBorrowerName}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="ln-id" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.borrowerIdLabel}
					</label>
					<input
						id="ln-id"
						name="borrowerIdentifier"
						type="text"
						bind:value={lnBorrowerId}
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="ln-class" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.borrowerClassLabel}
					</label>
					<input
						id="ln-class"
						name="borrowerClass"
						type="text"
						bind:value={lnBorrowerClass}
						placeholder="XI IPA 2"
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="ln-phone" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.borrowerPhoneLabel}
					</label>
					<input
						id="ln-phone"
						name="borrowerPhone"
						type="tel"
						bind:value={lnBorrowerPhone}
						placeholder="0812xxxxxxxx"
						class="w-full py-1.5 px-3 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="ln-borrowed" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.borrowedAtLabel} *
					</label>
					<input
						id="ln-borrowed"
						name="borrowedAt"
						type="date"
						required
						bind:value={lnBorrowedAt}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>

				<div>
					<label for="ln-due" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						{t.dueDateLabel} *
					</label>
					<input
						id="ln-due"
						name="dueDate"
						type="date"
						required
						bind:value={lnDueDate}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
					/>
				</div>
			</div>

			<div>
				<label for="ln-notes" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					{t.notesLabel}
				</label>
				<textarea
					id="ln-notes"
					name="notes"
					rows="2"
					bind:value={lnNotes}
					class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
				></textarea>
			</div>

			<div class="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
				<button
					type="button"
					onclick={() => (loanModalOpen = false)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
				>
					{common.cancel}
				</button>
				<button
					type="submit"
					disabled={isSavingLoan || data.loanableBooks.length === 0}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer disabled:opacity-50"
				>
					{isSavingLoan ? common.saving : common.save}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Delete Book Confirm -->
{#if deleteBookTarget}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (deleteBookTarget = null)}
		></div>
		<form
			method="POST"
			action="?/deleteBook"
			use:enhance={() => {
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						deleteBookTarget = null;
					}
				};
			}}
			class="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			<input type="hidden" name="bookId" value={deleteBookTarget.id} />
			<h3 class="text-sm font-bold text-slate-900 dark:text-white">{t.confirmDeleteBookTitle}</h3>
			<p class="text-xs text-slate-600 dark:text-slate-300">
				{deleteBookTarget.title} ({deleteBookTarget.bookCode})
			</p>
			<div class="flex justify-end gap-2">
				<button
					type="button"
					onclick={() => (deleteBookTarget = null)}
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

<!-- Delete Loan Confirm -->
{#if deleteLoanTarget}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-sm"
			role="presentation"
			onclick={() => (deleteLoanTarget = null)}
		></div>
		<form
			method="POST"
			action="?/deleteLoan"
			use:enhance={() => {
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') {
						toast.success(common.saved);
						deleteLoanTarget = null;
					}
				};
			}}
			class="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 space-y-4"
		>
			<input type="hidden" name="loanId" value={deleteLoanTarget.id} />
			<h3 class="text-sm font-bold text-slate-900 dark:text-white">{t.confirmDeleteLoanTitle}</h3>
			<p class="text-xs text-slate-600 dark:text-slate-300">
				{deleteLoanTarget.loanCode} — {deleteLoanTarget.borrowerName}
			</p>
			<div class="flex justify-end gap-2">
				<button
					type="button"
					onclick={() => (deleteLoanTarget = null)}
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
