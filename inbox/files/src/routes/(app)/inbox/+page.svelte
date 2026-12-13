<script lang="ts">
	import {
		Inbox,
		Search,
		Mail,
		Phone,
		Building,
		Calendar,
		Clock,
		Trash,
		Eye,
		X,
		ExternalLink,
		CircleCheck,
		ShieldAlert,
		Archive,
		MessageSquare,
		Save,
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

	let search = $state('');
	let statusFilter = $state('all');

	$effect.pre(() => {
		search = data.filters.search || '';
		statusFilter = data.filters.status || 'all';
	});

	let selectedInquiry = $state<any | null>(null);
	let editNotes = $state('');
	let editStatus = $state('new');
	let isUpdating = $state(false);

	let deleteModalOpen = $state(false);
	let inquiryToDelete = $state<any | null>(null);

	function applyFilters() {
		const query = new URLSearchParams();
		if (statusFilter && statusFilter !== 'all') query.set('status', statusFilter);
		if (search.trim()) query.set('search', search.trim());
		goto(`?${query.toString()}`, { keepFocus: true, noScroll: true });
	}

	function formatDate(d: string | Date): string {
		return new Date(d).toLocaleDateString(i18n.locale === 'id' ? 'id-ID' : 'en-US', {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function openInquiry(item: any) {
		selectedInquiry = item;
		editNotes = item.adminNotes || '';
		editStatus = item.status;

		// Automatically mark as read if it was new
		if (item.status === 'new') {
			item.status = 'read';
			const fd = new FormData();
			fd.append('id', item.id);
			fd.append('status', 'read');
			fetch('?/updateStatus', { method: 'POST', body: fd }).then(() => invalidateAll());
		}
	}

	function closeInquiry() {
		selectedInquiry = null;
	}

	function promptDelete(item: any) {
		inquiryToDelete = item;
		deleteModalOpen = true;
	}

	function getStatusBadge(st: string) {
		switch (st) {
			case 'new':
				return {
					label: i18n.locale === 'id' ? 'Pesan Baru' : 'New',
					bg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
				};
			case 'read':
				return {
					label: i18n.locale === 'id' ? 'Dibaca' : 'Read',
					bg: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
				};
			case 'replied':
				return {
					label: i18n.locale === 'id' ? 'Dibalas' : 'Replied',
					bg: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800'
				};
			case 'archived':
				return {
					label: i18n.locale === 'id' ? 'Diarsipkan' : 'Archived',
					bg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800'
				};
			case 'spam':
				return {
					label: 'Spam',
					bg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800'
				};
			default:
				return {
					label: st,
					bg: 'bg-slate-100 text-slate-600 border-slate-200'
				};
		}
	}

	let statusTabs = $derived([
		{ id: 'all', label: i18n.locale === 'id' ? 'Semua Pesan' : 'All Messages', count: data.inquiriesData.stats.total },
		{ id: 'new', label: i18n.locale === 'id' ? 'Baru' : 'New', count: data.inquiriesData.stats.new },
		{ id: 'read', label: i18n.locale === 'id' ? 'Dibaca' : 'Read', count: data.inquiriesData.stats.read },
		{ id: 'replied', label: i18n.locale === 'id' ? 'Dibalas' : 'Replied', count: data.inquiriesData.stats.replied },
		{ id: 'archived', label: i18n.locale === 'id' ? 'Arsip' : 'Archived', count: data.inquiriesData.stats.archived },
		{ id: 'spam', label: 'Spam', count: data.inquiriesData.stats.spam }
	]);
</script>

<svelte:head>
	<title>{i18n.t.inbox.title} - Enterprise Dashboard</title>
</svelte:head>

<div class="space-y-5 pb-16">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
		<div>
			<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
				<Inbox class="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
				<span>{i18n.t.inbox.title}</span>
				{#if data.inquiriesData.stats.new > 0}
					<span class="px-2 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
						{data.inquiriesData.stats.new} {i18n.locale === 'id' ? 'Pesan Baru' : 'New'}
					</span>
				{/if}
			</h1>
		</div>
	</div>

	<!-- Overview Stats Cards -->
	<div class="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.locale === 'id' ? 'Total Masuk' : 'Total Inquiries'}</span>
			<div class="text-xl font-bold text-slate-900 dark:text-white mt-1">
				{data.inquiriesData.stats.total}
			</div>
		</div>

		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.locale === 'id' ? 'Belum Dibaca' : 'Unread'}</span>
			<div class="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
				{data.inquiriesData.stats.new}
			</div>
		</div>

		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.locale === 'id' ? 'Telah Dibalas' : 'Replied'}</span>
			<div class="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
				{data.inquiriesData.stats.replied}
			</div>
		</div>

		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.locale === 'id' ? 'Arsip & Spam' : 'Archived & Spam'}</span>
			<div class="text-xl font-bold text-slate-600 dark:text-slate-400 mt-1">
				{data.inquiriesData.stats.archived + data.inquiriesData.stats.spam}
			</div>
		</div>
	</div>

	<!-- Filter Tabs & Search Bar -->
	<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
		<!-- Status Tabs -->
		<div class="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 md:pb-0 scrollbar-none">
			{#each statusTabs as tab}
				<button
					type="button"
					onclick={() => { statusFilter = tab.id; applyFilters(); }}
					class="px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer shrink-0 flex items-center gap-1.5 {statusFilter === tab.id
						? 'bg-indigo-600 text-white shadow-xs'
						: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}"
				>
					<span>{tab.label}</span>
					<span class="px-1.5 py-0.2 rounded-md text-[10px] {statusFilter === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'} font-bold">
						{tab.count}
					</span>
				</button>
			{/each}
		</div>

		<!-- Search Input -->
		<div class="relative shrink-0">
			<Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
			<input
				type="text"
				bind:value={search}
				onkeydown={(e) => { if (e.key === 'Enter') applyFilters(); }}
				placeholder={i18n.locale === 'id' ? 'Cari pengirim, subjek, pesan...' : 'Search sender, subject, message...'}
				class="pl-9 pr-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full md:w-64"
			/>
		</div>
	</div>

	<!-- Inquiries List -->
	{#if data.inquiriesData.items.length === 0}
		<div class="p-8 sm:p-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 space-y-3">
			<div class="mx-auto w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
				<Inbox class="w-5 h-5" />
			</div>
			<h3 class="font-bold text-sm text-slate-800 dark:text-slate-200">
				{i18n.locale === 'id' ? 'Kotak Pesan Masih Kosong' : 'No Inquiries Found'}
			</h3>
			<p class="text-xs text-slate-400 max-w-sm mx-auto">
				{search
					? (i18n.locale === 'id' ? 'Tidak ada pesan yang sesuai dengan kata kunci pencarian.' : 'No messages matched your search query.')
					: (i18n.locale === 'id' ? 'Belum ada pesan yang masuk dari pengunjung formulir kontak publik.' : 'No messages have been submitted through the public contact form yet.')}
			</p>
		</div>
	{:else}
		<div class="space-y-3">
			{#each data.inquiriesData.items as item (item.id)}
				{@const badge = getStatusBadge(item.status)}
				<div
					class="p-4 sm:p-5 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 {item.status === 'new'
						? 'border-indigo-300 dark:border-indigo-900/60 bg-indigo-50/20 dark:bg-indigo-950/20 shadow-xs'
						: 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'}"
				>
					<!-- Sender & Subject Info -->
					<div class="flex items-start gap-3.5 min-w-0 flex-1">
						<!-- Avatar Initial -->
						<div class="w-10 h-10 rounded-xl bg-linear-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
							{item.name.charAt(0).toUpperCase()}
						</div>

						<div class="min-w-0 space-y-1 flex-1">
							<div class="flex items-center gap-2.5 flex-wrap">
								<span class="text-sm font-bold text-slate-900 dark:text-white truncate">
									{item.name}
								</span>
								{#if item.company}
									<span class="text-xs text-slate-400 flex items-center gap-1">
										<Building class="w-3 h-3" />
										<span>{item.company}</span>
									</span>
								{/if}
								<span class="px-2 py-0.5 rounded-full text-[10px] font-bold border {badge.bg}">
									{badge.label}
								</span>
							</div>

							<button
								type="button"
								onclick={() => openInquiry(item)}
								class="text-left text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors block truncate cursor-pointer"
							>
								{item.subject}
							</button>

							<p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
								{item.message}
							</p>

							<div class="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
								<span class="flex items-center gap-1">
									<Mail class="w-3 h-3" />
									<span>{item.email}</span>
								</span>
								{#if item.phone}
									<span class="flex items-center gap-1">
										<Phone class="w-3 h-3" />
										<span>{item.phone}</span>
									</span>
								{/if}
								<span class="flex items-center gap-1">
									<Calendar class="w-3 h-3" />
									<span>{formatDate(item.createdAt)}</span>
								</span>
							</div>
						</div>
					</div>

					<!-- Quick Actions -->
					<div class="flex items-center gap-2 shrink-0 self-end md:self-center">
						<button
							type="button"
							onclick={() => openInquiry(item)}
							class="px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
						>
							<Eye class="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
							<span>{i18n.locale === 'id' ? 'Buka Pesan' : 'View Message'}</span>
						</button>

						<a
							href="mailto:{item.email}?subject=Re: {encodeURIComponent(item.subject)}"
							class="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-xs"
							title={i18n.locale === 'id' ? 'Balas via Email' : 'Reply via Email'}
						>
							<Mail class="w-3.5 h-3.5" />
						</a>

						<button
							type="button"
							onclick={() => promptDelete(item)}
							class="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
							title={i18n.t.common.delete}
						>
							<Trash class="w-3.5 h-3.5" />
						</button>
					</div>
				</div>
			{/each}
		</div>

		<!-- Pagination -->
		{#if data.inquiriesData.totalPages > 1}
			<div class="flex items-center justify-center gap-2 pt-4">
				{#each Array.from({ length: data.inquiriesData.totalPages }, (_, i) => i + 1) as p}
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
	{/if}
</div>

<!-- Modal Detail & Manajemen Pesan Masuk -->
{#if selectedInquiry}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
		role="dialog"
		aria-modal="true"
	>
		<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
			<!-- Header -->
			<div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
				<div class="flex items-center gap-2.5 min-w-0">
					<div class="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-xs">
						<Mail class="w-4 h-4" />
					</div>
					<div class="min-w-0">
						<h3 class="font-bold text-sm text-slate-900 dark:text-white truncate">
							{selectedInquiry.subject}
						</h3>
						<span class="text-xs text-slate-400 block truncate">
							{selectedInquiry.name} ({selectedInquiry.email})
						</span>
					</div>
				</div>

				<button
					type="button"
					onclick={closeInquiry}
					class="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
					title={i18n.t.common.close}
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Body -->
			<div class="p-5 overflow-y-auto space-y-4 flex-1">
				<!-- Sender Meta Grid -->
				<div class="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
					<div>
						<span class="text-slate-400 font-medium block">{i18n.locale === 'id' ? 'Pengirim' : 'Sender'}</span>
						<strong class="text-slate-800 dark:text-slate-200">{selectedInquiry.name}</strong>
					</div>
					<div>
						<span class="text-slate-400 font-medium block">Email</span>
						<a href="mailto:{selectedInquiry.email}" class="text-indigo-600 dark:text-indigo-400 font-semibold truncate block">
							{selectedInquiry.email}
						</a>
					</div>
					{#if selectedInquiry.phone}
						<div>
							<span class="text-slate-400 font-medium block">{i18n.locale === 'id' ? 'Telepon / WA' : 'Phone / WA'}</span>
							<strong class="text-slate-800 dark:text-slate-200">{selectedInquiry.phone}</strong>
						</div>
					{/if}
					{#if selectedInquiry.company}
						<div>
							<span class="text-slate-400 font-medium block">{i18n.locale === 'id' ? 'Organisasi' : 'Company'}</span>
							<strong class="text-slate-800 dark:text-slate-200">{selectedInquiry.company}</strong>
						</div>
					{/if}
					<div>
						<span class="text-slate-400 font-medium block">{i18n.locale === 'id' ? 'Waktu Masuk' : 'Received'}</span>
						<span class="text-slate-600 dark:text-slate-400">{formatDate(selectedInquiry.createdAt)}</span>
					</div>
					{#if selectedInquiry.ipAddress}
						<div>
							<span class="text-slate-400 font-medium block">Alamat IP</span>
							<span class="text-slate-500 font-mono text-[11px]">{selectedInquiry.ipAddress}</span>
						</div>
					{/if}
				</div>

				<!-- Message Content -->
				<div class="space-y-1.5">
					<span class="text-xs font-bold text-slate-700 dark:text-slate-300">
						{i18n.locale === 'id' ? 'Isi Pesan Lengkap:' : 'Message Content:'}
					</span>
					<div class="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-sans">
						{selectedInquiry.message}
					</div>
				</div>

				<!-- Quick Reply Action -->
				<div class="flex items-center gap-2">
					<a
						href="mailto:{selectedInquiry.email}?subject=Re: {encodeURIComponent(selectedInquiry.subject)}"
						class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-1.5 shadow-xs shadow-indigo-600/20"
					>
						<Mail class="w-3.5 h-3.5" />
						<span>{i18n.locale === 'id' ? 'Kirim Email Balasan' : 'Reply via Email Client'}</span>
						<ExternalLink class="w-3 h-3 ml-0.5" />
					</a>
				</div>

				<!-- Status & Admin Internal Notes Form -->
				<form
					method="POST"
					action="?/updateStatus"
					use:enhance={() => {
						isUpdating = true;
						return async ({ result, update }) => {
							isUpdating = false;
							if (result.type === 'success') {
								toast.success(i18n.locale === 'id' ? 'Perubahan berhasil disimpan!' : 'Changes saved successfully!');
								closeInquiry();
							} else {
								toast.error(i18n.locale === 'id' ? 'Gagal memperbarui pesan.' : 'Failed to update message.');
							}
							await update();
						};
					}}
					class="space-y-3.5 pt-3 border-t border-slate-100 dark:border-slate-800"
				>
					<input type="hidden" name="id" value={selectedInquiry.id} />

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
						<div class="space-y-1">
							<label for="inquiry-status" class="text-xs font-semibold text-slate-700 dark:text-slate-300">
								{i18n.locale === 'id' ? 'Status Penanganan' : 'Status'}
							</label>
							<select
								id="inquiry-status"
								name="status"
								bind:value={editStatus}
								class="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none cursor-pointer"
							>
								<option value="new">{i18n.locale === 'id' ? 'Pesan Baru (Unread)' : 'New (Unread)'}</option>
								<option value="read">{i18n.locale === 'id' ? 'Sudah Dibaca' : 'Read'}</option>
								<option value="replied">{i18n.locale === 'id' ? 'Sudah Dibalas' : 'Replied'}</option>
								<option value="archived">{i18n.locale === 'id' ? 'Diarsipkan' : 'Archived'}</option>
								<option value="spam">Spam</option>
							</select>
						</div>
					</div>

					<div class="space-y-1">
						<label for="admin-notes" class="text-xs font-semibold text-slate-700 dark:text-slate-300">
							{i18n.locale === 'id' ? 'Catatan Internal Staf / Tindak Lanjut' : 'Internal Staff Notes'}
						</label>
						<textarea
							id="admin-notes"
							name="adminNotes"
							bind:value={editNotes}
							rows="2"
							placeholder={i18n.locale === 'id' ? 'Tuliskan catatan tindak lanjut internal mengenai pesan ini...' : 'Internal notes about follow up on this inquiry...'}
							class="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
						></textarea>
					</div>

					<div class="flex justify-end gap-2 pt-2">
						<button
							type="submit"
							disabled={isUpdating}
							class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
						>
							<Save class="w-3.5 h-3.5" />
							<span>{isUpdating ? (i18n.locale === 'id' ? 'Menyimpan...' : 'Saving...') : i18n.t.common.save}</span>
						</button>
					</div>
				</form>
			</div>
		</div>
	</div>
{/if}

<!-- Modal Konfirmasi Hapus -->
<ConfirmModal
	open={deleteModalOpen}
	title={i18n.locale === 'id' ? 'Hapus Pesan Kontak' : 'Delete Contact Inquiry'}
	message={i18n.locale === 'id'
		? `Apakah Anda yakin ingin menghapus pesan dari '${inquiryToDelete?.name}'? Tindakan ini tidak dapat dibatalkan.`
		: `Are you sure you want to delete inquiry from '${inquiryToDelete?.name}'? This action cannot be undone.`}
	confirmText={i18n.t.common.delete}
	isDestructive={true}
	onCancel={() => { deleteModalOpen = false; inquiryToDelete = null; }}
	onConfirm={async () => {
		if (!inquiryToDelete) return;
		const fd = new FormData();
		fd.append('id', inquiryToDelete.id);
		const res = await fetch('?/delete', { method: 'POST', body: fd });
		deleteModalOpen = false;
		if (res.ok) {
			toast.success(i18n.locale === 'id' ? 'Pesan berhasil dihapus.' : 'Message deleted.');
			if (selectedInquiry?.id === inquiryToDelete.id) {
				selectedInquiry = null;
			}
			inquiryToDelete = null;
			await invalidateAll();
		} else {
			toast.error(i18n.locale === 'id' ? 'Gagal menghapus pesan.' : 'Failed to delete message.');
		}
	}}
/>
