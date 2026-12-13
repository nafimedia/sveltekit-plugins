<script lang="ts">
	import {
		Mail,
		Send,
		Users,
		UserPlus,
		FileSpreadsheet,
		Search,
		Trash,
		Eye,
		X,
		Calendar,
		Check,
		CircleCheck,
		CircleAlert,
		LoaderCircle
	} from '@lucide/svelte';
	import { enhance } from '$app/forms';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let currentTab = $state<'subscribers' | 'broadcast'>('subscribers');
	let search = $state('');
	let statusFilter = $state('all');

	$effect.pre(() => {
		currentTab = (data.activeTab as any) || 'subscribers';
		search = data.filters.search || '';
		statusFilter = data.filters.status || 'all';
	});

	// Add subscriber modal state
	let addModalOpen = $state(false);
	let newEmail = $state('');
	let newName = $state('');
	let isAdding = $state(false);

	// Delete subscriber modal state
	let deleteSubModalOpen = $state(false);
	let subToDelete = $state<any | null>(null);

	// Delete broadcast modal state
	let deleteBroadcastModalOpen = $state(false);
	let broadcastToDelete = $state<any | null>(null);

	// Broadcast composer state
	let broadcastSubject = $state('');
	let broadcastContent = $state('');
	let isSendingBroadcast = $state(false);
	let showPreviewBroadcast = $state(false);

	// View past broadcast modal
	let selectedBroadcast = $state<any | null>(null);

	function applyFilters() {
		const query = new URLSearchParams();
		query.set('tab', currentTab);
		if (statusFilter && statusFilter !== 'all') query.set('status', statusFilter);
		if (search.trim()) query.set('search', search.trim());
		goto(`?${query.toString()}`, { keepFocus: true, noScroll: true });
	}

	function switchTab(tab: 'subscribers' | 'broadcast') {
		currentTab = tab;
		const query = new URLSearchParams(page.url.searchParams);
		query.set('tab', tab);
		goto(`?${query.toString()}`, { keepFocus: true, noScroll: true });
	}

	function formatDate(d: string | Date | null | undefined): string {
		if (!d) return '-';
		return new Date(d).toLocaleDateString(i18n.locale === 'id' ? 'id-ID' : 'en-US', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});
	}

	function exportSubscribersCsv() {
		if (data.subscribersData.items.length === 0) {
			toast.error(i18n.locale === 'id' ? 'Tidak ada data pelanggan untuk diekspor.' : 'No subscribers data to export.');
			return;
		}

		const headers = ['Email', 'Nama', 'Status', 'Sumber', 'Tanggal Berlangganan'];
		const rows = data.subscribersData.items.map((s: any) => [
			`"${s.email}"`,
			`"${s.name || ''}"`,
			`"${s.status}"`,
			`"${s.source}"`,
			`"${s.subscribedAt ? new Date(s.subscribedAt).toISOString() : ''}"`
		]);

		const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e: string[]) => e.join(','))].join('\n');
		const encodedUri = encodeURI(csvContent);
		const link = document.createElement('a');
		link.setAttribute('href', encodedUri);
		link.setAttribute('download', `subscribers_${new Date().toISOString().split('T')[0]}.csv`);
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		toast.success(i18n.locale === 'id' ? 'Berkas CSV berhasil diunduh!' : 'CSV file downloaded!');
	}
</script>

<svelte:head>
	<title>{i18n.t.newsletter.title} - Enterprise Dashboard</title>
</svelte:head>

<div class="space-y-5 pb-16">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
		<div>
			<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
				<Mail class="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
				<span>{i18n.t.newsletter.title}</span>
			</h1>
		</div>

		<!-- Tab Switcher -->
		<div class="flex items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-full sm:w-fit">
			<button
				type="button"
				onclick={() => switchTab('subscribers')}
				class="flex-1 sm:flex-initial justify-center px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 {currentTab === 'subscribers'
					? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
					: 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
			>
				<Users class="w-3.5 h-3.5" />
				<span>{i18n.locale === 'id' ? 'Daftar Pelanggan' : 'Subscribers'}</span>
				<span class="px-1.5 py-0.2 rounded-md text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold">
					{data.subscribersData.stats.total}
				</span>
			</button>

			<button
				type="button"
				onclick={() => switchTab('broadcast')}
				class="flex-1 sm:flex-initial justify-center px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 {currentTab === 'broadcast'
					? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
					: 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
			>
				<Send class="w-3.5 h-3.5" />
				<span>{i18n.locale === 'id' ? 'Siaran Email (Broadcast)' : 'Broadcast'}</span>
				<span class="px-1.5 py-0.2 rounded-md text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold">
					{data.broadcasts.length}
				</span>
			</button>
		</div>
	</div>

	<!-- Stats Overview Cards -->
	<div class="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.locale === 'id' ? 'Total Pelanggan' : 'Total Subscribers'}</span>
			<div class="text-xl font-bold text-slate-900 dark:text-white mt-1">
				{data.subscribersData.stats.total}
			</div>
		</div>

		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.locale === 'id' ? 'Pelanggan Aktif' : 'Active Subscribers'}</span>
			<div class="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
				{data.subscribersData.stats.active}
			</div>
		</div>

		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.locale === 'id' ? 'Berhenti Langganan' : 'Unsubscribed'}</span>
			<div class="text-xl font-bold text-slate-500 dark:text-slate-400 mt-1">
				{data.subscribersData.stats.unsubscribed}
			</div>
		</div>

		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.locale === 'id' ? 'Siaran Terkirim' : 'Broadcasts Sent'}</span>
			<div class="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
				{data.broadcasts.length}
			</div>
		</div>
	</div>

	<!-- TAB 1: SUBSCRIBERS LIST -->
	{#if currentTab === 'subscribers'}
		<!-- Controls Bar -->
		<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
			<div class="flex items-center gap-1.5 flex-wrap">
				<!-- Status Tabs -->
				{#each [
					{ id: 'all', label: i18n.locale === 'id' ? 'Semua' : 'All' },
					{ id: 'active', label: i18n.locale === 'id' ? 'Aktif' : 'Active' },
					{ id: 'unsubscribed', label: i18n.locale === 'id' ? 'Berhenti' : 'Unsubscribed' }
				] as tab}
					<button
						type="button"
						onclick={() => { statusFilter = tab.id; applyFilters(); }}
						class="px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer {statusFilter === tab.id
							? 'bg-indigo-600 text-white shadow-xs'
							: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}"
					>
						{tab.label}
					</button>
				{/each}
			</div>

			<div class="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full md:w-auto">
				<div class="relative w-full sm:w-56">
					<Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
					<input
						type="text"
						bind:value={search}
						onkeydown={(e) => { if (e.key === 'Enter') applyFilters(); }}
						placeholder={i18n.locale === 'id' ? 'Cari email atau nama...' : 'Search email or name...'}
						class="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>

				<div class="flex items-center gap-2 w-full sm:w-auto">
					<button
						type="button"
						onclick={exportSubscribersCsv}
						class="flex-1 sm:flex-initial justify-center px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
						title="Ekspor ke CSV"
					>
						<FileSpreadsheet class="w-3.5 h-3.5 text-emerald-600" />
						<span>CSV</span>
					</button>

					<button
						type="button"
						onclick={() => addModalOpen = true}
						class="flex-1 sm:flex-initial justify-center px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
					>
						<UserPlus class="w-3.5 h-3.5" />
						<span>{i18n.locale === 'id' ? 'Tambah Pelanggan' : 'Add Subscriber'}</span>
					</button>
				</div>
			</div>
		</div>

		<!-- Subscribers Table -->
		{#if data.subscribersData.items.length === 0}
			<div class="p-8 sm:p-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 space-y-3">
				<div class="mx-auto w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
					<Users class="w-5 h-5" />
				</div>
				<h3 class="font-bold text-sm text-slate-800 dark:text-slate-200">
					{i18n.locale === 'id' ? 'Belum Ada Pelanggan Buletin' : 'No Subscribers Yet'}
				</h3>
				<p class="text-xs text-slate-400 max-w-sm mx-auto">
					{search
						? (i18n.locale === 'id' ? 'Tidak ada pelanggan yang sesuai dengan pencarian.' : 'No subscribers matched your search keywords.')
						: (i18n.locale === 'id' ? 'Pengunjung yang mendaftarkan email lewat widget situs akan otomatis terdaftar di sini.' : 'Visitors who subscribe via the website widget will appear here.')}
				</p>
			</div>
		{:else}
			<div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
				<div class="overflow-x-auto">
					<table class="w-full text-left text-xs">
						<thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
							<tr>
								<th class="py-2.5 px-3">Email</th>
								<th class="py-2.5 px-3">{i18n.locale === 'id' ? 'Nama' : 'Name'}</th>
								<th class="py-2.5 px-3">Status</th>
								<th class="py-2.5 px-3">{i18n.locale === 'id' ? 'Sumber' : 'Source'}</th>
								<th class="py-2.5 px-3">{i18n.locale === 'id' ? 'Bergabung' : 'Joined'}</th>
								<th class="py-2.5 px-3 text-right">{i18n.t.common.actions}</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
							{#each data.subscribersData.items as sub (sub.id)}
								<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
									<td class="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
										{sub.email}
									</td>
									<td class="py-2.5 px-3 text-slate-600 dark:text-slate-300">
										{sub.name || '-'}
									</td>
									<td class="py-2.5 px-3">
										{#if sub.status === 'active'}
											<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
												{i18n.locale === 'id' ? 'Aktif' : 'Active'}
											</span>
										{:else}
											<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
												{i18n.locale === 'id' ? 'Berhenti' : 'Unsubscribed'}
											</span>
										{/if}
									</td>
									<td class="py-2.5 px-3 text-slate-400 font-mono text-[11px]">
										{sub.source}
									</td>
									<td class="py-2.5 px-3 text-slate-400">
										{formatDate(sub.subscribedAt || sub.createdAt)}
									</td>
									<td class="py-2.5 px-3 text-right">
										<div class="flex items-center justify-end gap-1.5">
											<form
												method="POST"
												action="?/toggleStatus"
												use:enhance={() => {
													return async ({ result, update }) => {
														if (result.type === 'success') {
															toast.success(i18n.locale === 'id' ? 'Status pelanggan diperbarui.' : 'Status updated.');
														}
														await update();
													};
												}}
											>
												<input type="hidden" name="id" value={sub.id} />
												<button
													type="submit"
													class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer {sub.status === 'active'
														? 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
														: 'border-emerald-200 dark:border-emerald-800 text-emerald-600 hover:bg-emerald-50'}"
												>
													{sub.status === 'active' ? (i18n.locale === 'id' ? 'Nonaktifkan' : 'Deactivate') : (i18n.locale === 'id' ? 'Aktifkan' : 'Activate')}
												</button>
											</form>

											<button
												type="button"
												onclick={() => { subToDelete = sub; deleteSubModalOpen = true; }}
												class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
												title={i18n.t.common.delete}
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

				<!-- Pagination -->
				{#if data.subscribersData.totalPages > 1}
					<div class="flex items-center justify-center gap-2 p-4 border-t border-slate-100 dark:border-slate-800">
						{#each Array.from({ length: data.subscribersData.totalPages }, (_, i) => i + 1) as p}
							<button
								type="button"
								onclick={() => {
									const q = new URLSearchParams(page.url.searchParams);
									q.set('page', p.toString());
									goto(`?${q.toString()}`);
								}}
								class="w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer {data.filters.page === p
									? 'bg-indigo-600 text-white shadow-xs'
									: 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'}"
							>
								{p}
							</button>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	{:else}
		<!-- TAB 2: BROADCAST CAMPAIGNS -->
		<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
			<!-- Broadcast Composer (7 cols) -->
			<div class="lg:col-span-7 space-y-4">
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
					<div class="flex items-center justify-between">
						<h3 class="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
							<Send class="w-4 h-4 text-indigo-600" />
							<span>{i18n.locale === 'id' ? 'Buat Siaran Baru' : 'Compose New Broadcast'}</span>
						</h3>
						<span class="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60">
							{data.subscribersData.stats.active} {i18n.locale === 'id' ? 'Penerima Aktif' : 'Active Recipients'}
						</span>
					</div>

					<form
						method="POST"
						action="?/sendBroadcast"
						use:enhance={() => {
							isSendingBroadcast = true;
							return async ({ result, update }) => {
								isSendingBroadcast = false;
								if (result.type === 'success') {
									toast.success((result.data as any)?.message || (i18n.locale === 'id' ? 'Siaran berhasil dikirimkan!' : 'Broadcast dispatched!'));
									broadcastSubject = '';
									broadcastContent = '';
								} else if (result.type === 'failure') {
									toast.error((result.data as any)?.error || (i18n.locale === 'id' ? 'Gagal mengirim siaran.' : 'Failed to send broadcast.'));
								}
								await update();
							};
						}}
						class="space-y-3.5"
					>
						<div class="space-y-1">
							<label for="broadcast-subject" class="text-xs font-semibold text-slate-700 dark:text-slate-300">
								{i18n.locale === 'id' ? 'Subjek Email Siaran' : 'Email Subject'} <span class="text-rose-500">*</span>
							</label>
							<input
								id="broadcast-subject"
								type="text"
								name="subject"
								required
								bind:value={broadcastSubject}
								placeholder={i18n.locale === 'id' ? 'Contoh: Update Fitur & Artikel Terbaru Minggu Ini' : 'e.g. Feature Updates & Weekly Digest'}
								class="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
							/>
						</div>

						<div class="space-y-1">
							<div class="flex items-center justify-between">
								<label for="broadcast-content" class="text-xs font-semibold text-slate-700 dark:text-slate-300">
									{i18n.locale === 'id' ? 'Isi Pesan Buletin' : 'Message Body'} <span class="text-rose-500">*</span>
								</label>
								<button
									type="button"
									onclick={() => showPreviewBroadcast = !showPreviewBroadcast}
									class="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer flex items-center gap-1"
								>
									<Eye class="w-3 h-3" />
									<span>{showPreviewBroadcast ? (i18n.locale === 'id' ? 'Sembunyikan Pratinjau' : 'Hide Preview') : (i18n.locale === 'id' ? 'Lihat Pratinjau' : 'Show Preview')}</span>
								</button>
							</div>
							<textarea
								id="broadcast-content"
								name="content"
								required
								rows="7"
								bind:value={broadcastContent}
								placeholder={i18n.locale === 'id' ? 'Tuliskan kabar, pengumuman, atau rangkuman artikel yang ingin Anda sampaikan kepada pelanggan...' : 'Write your announcements, news, or articles digest for your subscribers...'}
								class="w-full px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs font-sans leading-relaxed"
							></textarea>
						</div>

						<!-- Live Email Preview Box -->
						{#if showPreviewBroadcast}
							<div class="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50/30 dark:bg-indigo-950/20 space-y-2">
								<span class="text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
									{i18n.locale === 'id' ? 'Pratinjau Tampilan Email:' : 'Email Preview:'}
								</span>
								<div class="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
									<h4 class="font-bold text-sm text-slate-900 dark:text-white">
										{broadcastSubject || (i18n.locale === 'id' ? '(Subjek Kosong)' : '(Empty Subject)')}
									</h4>
									<div class="text-slate-600 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
										{broadcastContent || (i18n.locale === 'id' ? '(Isi pesan buletin belum dituliskan...)' : '(Message content is empty...)')}
									</div>
								</div>
							</div>
						{/if}

						<div class="pt-2 flex items-center justify-between">
							<span class="text-xs text-slate-400">
								{data.subscribersData.stats.active === 0
									? (i18n.locale === 'id' ? '⚠️ Tambahkan pelanggan terlebih dahulu untuk mengirim siaran.' : '⚠️ Add active subscribers first.')
									: ''}
							</span>

							<button
								type="submit"
								disabled={isSendingBroadcast || data.subscribersData.stats.active === 0 || !broadcastSubject.trim() || !broadcastContent.trim()}
								class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
							>
								{#if isSendingBroadcast}
									<LoaderCircle class="w-3.5 h-3.5 animate-spin" />
									<span>{i18n.locale === 'id' ? 'Mengirim Siaran...' : 'Sending Broadcast...'}</span>
								{:else}
									<Send class="w-3.5 h-3.5" />
									<span>{i18n.locale === 'id' ? 'Kirim Siaran Sekarang' : 'Send Broadcast Now'}</span>
								{/if}
							</button>
						</div>
					</form>
				</div>
			</div>

			<!-- Broadcast History (5 cols) -->
			<div class="lg:col-span-5 space-y-4">
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
					<h3 class="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
						<Calendar class="w-4 h-4 text-indigo-600" />
						<span>{i18n.locale === 'id' ? 'Riwayat Siaran Terkirim' : 'Broadcast History'}</span>
					</h3>

					{#if data.broadcasts.length === 0}
						<div class="py-10 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-4">
							<Send class="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
							<p class="text-xs text-slate-400">
								{i18n.locale === 'id' ? 'Belum ada siaran email yang pernah dikirimkan.' : 'No broadcast campaigns sent yet.'}
							</p>
						</div>
					{:else}
						<div class="space-y-3">
							{#each data.broadcasts as b (b.id)}
								<div class="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-2">
									<div class="flex items-start justify-between gap-2">
										<button
											type="button"
											onclick={() => selectedBroadcast = b}
											class="text-left font-bold text-xs text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors line-clamp-1 cursor-pointer"
										>
											{b.subject}
										</button>
										<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 shrink-0">
											{b.recipientsCount} {i18n.locale === 'id' ? 'Penerima' : 'Sent'}
										</span>
									</div>

									<p class="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
										{b.content}
									</p>

									<div class="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/50 dark:border-slate-700/50">
										<span>{formatDate(b.sentAt || b.createdAt)}</span>
										<div class="flex items-center gap-1">
											<button
												type="button"
												onclick={() => selectedBroadcast = b}
												class="p-1 text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
												title={i18n.locale === 'id' ? 'Lihat Detail Pesan' : 'View Message Details'}
											>
												<Eye class="w-3.5 h-3.5" />
											</button>
											<button
												type="button"
												onclick={() => { broadcastToDelete = b; deleteBroadcastModalOpen = true; }}
												class="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
												title={i18n.t.common.delete}
											>
												<Trash class="w-3.5 h-3.5" />
											</button>
										</div>
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</div>

<!-- Modal Tambah Pelanggan Manual -->
{#if addModalOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
		role="dialog"
		aria-modal="true"
	>
		<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
			<div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
				<h3 class="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
					<UserPlus class="w-4 h-4 text-indigo-600" />
					<span>{i18n.locale === 'id' ? 'Tambah Pelanggan Baru' : 'Add New Subscriber'}</span>
				</h3>
				<button
					type="button"
					onclick={() => addModalOpen = false}
					class="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<form
				method="POST"
				action="?/addSubscriber"
				use:enhance={() => {
					isAdding = true;
					return async ({ result, update }) => {
						isAdding = false;
						if (result.type === 'success') {
							toast.success((result.data as any)?.message || (i18n.locale === 'id' ? 'Pelanggan berhasil ditambahkan!' : 'Subscriber added!'));
							newEmail = '';
							newName = '';
							addModalOpen = false;
						} else if (result.type === 'failure') {
							toast.error((result.data as any)?.error || (i18n.locale === 'id' ? 'Gagal menambahkan pelanggan.' : 'Failed to add subscriber.'));
						}
						await update();
					};
				}}
				class="p-5 space-y-3.5"
			>
				<div class="space-y-1">
					<label for="new-sub-email" class="text-xs font-semibold text-slate-700 dark:text-slate-300">
						{i18n.locale === 'id' ? 'Alamat Email' : 'Email Address'} <span class="text-rose-500">*</span>
					</label>
					<input
						id="new-sub-email"
						type="email"
						name="email"
						required
						bind:value={newEmail}
						placeholder="user@example.com"
						class="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>

				<div class="space-y-1">
					<label for="new-sub-name" class="text-xs font-semibold text-slate-700 dark:text-slate-300">
						{i18n.locale === 'id' ? 'Nama Lengkap' : 'Full Name'} <span class="text-slate-400 font-normal">({i18n.locale === 'id' ? 'Opsional' : 'Optional'})</span>
					</label>
					<input
						id="new-sub-name"
						type="text"
						name="name"
						bind:value={newName}
						placeholder={i18n.locale === 'id' ? 'Budi' : 'John'}
						class="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
					/>
				</div>

				<div class="flex justify-end gap-2 pt-2">
					<button
						type="button"
						onclick={() => addModalOpen = false}
						class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
					>
						{i18n.t.common.cancel}
					</button>
					<button
						type="submit"
						disabled={isAdding}
						class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
					>
						{isAdding ? (i18n.locale === 'id' ? 'Menyimpan...' : 'Saving...') : (i18n.locale === 'id' ? 'Simpan Pelanggan' : 'Save Subscriber')}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- Modal Lihat Detail Broadcast -->
{#if selectedBroadcast}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
		role="dialog"
		aria-modal="true"
	>
		<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[85vh]">
			<div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
				<h3 class="font-bold text-sm text-slate-900 dark:text-white truncate">
					{selectedBroadcast.subject}
				</h3>
				<button
					type="button"
					onclick={() => selectedBroadcast = null}
					class="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="p-5 overflow-y-auto space-y-3.5">
				<div class="flex items-center gap-3 text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
					<span>{i18n.locale === 'id' ? 'Terkirim ke' : 'Sent to'}: <strong class="text-slate-800 dark:text-slate-200">{selectedBroadcast.recipientsCount} {i18n.locale === 'id' ? 'pelanggan' : 'subscribers'}</strong></span>
					<span>•</span>
					<span>{formatDate(selectedBroadcast.sentAt || selectedBroadcast.createdAt)}</span>
				</div>

				<div class="space-y-1">
					<span class="text-xs font-bold text-slate-700 dark:text-slate-300">{i18n.locale === 'id' ? 'Konten Siaran:' : 'Broadcast Content:'}</span>
					<div class="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-sans">
						{selectedBroadcast.content}
					</div>
				</div>
			</div>
		</div>
	</div>
{/if}

<!-- Modal Konfirmasi Hapus Pelanggan -->
<ConfirmModal
	open={deleteSubModalOpen}
	title={i18n.locale === 'id' ? 'Hapus Pelanggan' : 'Delete Subscriber'}
	message={i18n.locale === 'id'
		? `Apakah Anda yakin ingin menghapus '${subToDelete?.email}' dari daftar pelanggan buletin?`
		: `Are you sure you want to remove '${subToDelete?.email}' from newsletter subscribers?`}
	confirmText={i18n.t.common.delete}
	isDestructive={true}
	onCancel={() => { deleteSubModalOpen = false; subToDelete = null; }}
	onConfirm={async () => {
		if (!subToDelete) return;
		const fd = new FormData();
		fd.append('id', subToDelete.id);
		const res = await fetch('?/deleteSubscriber', { method: 'POST', body: fd });
		deleteSubModalOpen = false;
		if (res.ok) {
			toast.success(i18n.locale === 'id' ? 'Pelanggan berhasil dihapus.' : 'Subscriber deleted.');
			subToDelete = null;
			await invalidateAll();
		} else {
			toast.error(i18n.locale === 'id' ? 'Gagal menghapus pelanggan.' : 'Failed to delete subscriber.');
		}
	}}
/>

<!-- Modal Konfirmasi Hapus Riwayat Siaran -->
<ConfirmModal
	open={deleteBroadcastModalOpen}
	title={i18n.locale === 'id' ? 'Hapus Riwayat Siaran' : 'Delete Broadcast History'}
	message={i18n.locale === 'id'
		? `Apakah Anda yakin ingin menghapus arsip siaran '${broadcastToDelete?.subject}'? Tindakan ini tidak dapat dibatalkan.`
		: `Are you sure you want to delete broadcast '${broadcastToDelete?.subject}'? This action cannot be undone.`}
	confirmText={i18n.t.common.delete}
	isDestructive={true}
	onCancel={() => { deleteBroadcastModalOpen = false; broadcastToDelete = null; }}
	onConfirm={async () => {
		if (!broadcastToDelete) return;
		const fd = new FormData();
		fd.append('id', broadcastToDelete.id);
		const res = await fetch('?/deleteBroadcast', { method: 'POST', body: fd });
		deleteBroadcastModalOpen = false;
		if (res.ok) {
			toast.success(i18n.locale === 'id' ? 'Riwayat siaran berhasil dihapus.' : 'Broadcast record deleted.');
			broadcastToDelete = null;
			await invalidateAll();
		} else {
			toast.error(i18n.locale === 'id' ? 'Gagal menghapus riwayat siaran.' : 'Failed to delete broadcast.');
		}
	}}
/>
