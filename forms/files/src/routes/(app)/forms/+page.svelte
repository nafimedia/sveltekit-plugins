<script lang="ts">
	import {
		ClipboardList,
		Plus,
		Search,
		PenLine,
		ChartColumn,
		Share2,
		ExternalLink,
		Trash,
		Eye,
		Copy,
		CircleCheck,
		CircleAlert,
		LoaderCircle,
		X,
		Calendar,
		Users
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

	// Create modal state
	let createModalOpen = $state(false);
	let newTitle = $state('');
	let newDescription = $state('');
	let isCreating = $state(false);

	// Delete modal state
	let deleteModalOpen = $state(false);
	let formToDelete = $state<any | null>(null);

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
			year: 'numeric'
		});
	}

	function copyPublicLink(slug: string) {
		const origin = window.location.origin;
		const url = `${origin}/f/${slug}`;
		navigator.clipboard.writeText(url);
		toast.success(
			i18n.locale === 'id'
				? 'Tautan formulir publik berhasil disalin ke clipboard!'
				: 'Public form link copied to clipboard!'
		);
	}

	function getStatusBadge(st: string) {
		switch (st) {
			case 'published':
				return {
					label: i18n.locale === 'id' ? 'Terbit (Aktif)' : 'Published',
					bg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
				};
			case 'closed':
				return {
					label: i18n.locale === 'id' ? 'Ditutup' : 'Closed',
					bg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800'
				};
			default:
				return {
					label: i18n.locale === 'id' ? 'Draf' : 'Draft',
					bg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800'
				};
		}
	}

	async function toggleStatus(formItem: any, newStatus: string) {
		const fd = new FormData();
		fd.append('id', formItem.id);
		fd.append('status', newStatus);
		const res = await fetch('?/toggleStatus', { method: 'POST', body: fd });
		if (res.ok) {
			toast.success(
				i18n.locale === 'id' ? 'Status formulir berhasil diperbarui.' : 'Form status updated.'
			);
			await invalidateAll();
		} else {
			toast.error(
				i18n.locale === 'id' ? 'Gagal mengubah status formulir.' : 'Failed to update form status.'
			);
		}
	}

	let statusTabs = $derived([
		{ id: 'all', label: i18n.locale === 'id' ? 'Semua' : 'All', count: data.formsData.stats.total },
		{ id: 'published', label: i18n.locale === 'id' ? 'Terbit' : 'Published', count: data.formsData.stats.published },
		{ id: 'draft', label: i18n.locale === 'id' ? 'Draf' : 'Draft', count: data.formsData.stats.draft },
		{ id: 'closed', label: i18n.locale === 'id' ? 'Ditutup' : 'Closed', count: data.formsData.stats.closed }
	]);
</script>

<svelte:head>
	<title>{i18n.t.forms.title} - Enterprise Dashboard</title>
</svelte:head>

<div class="space-y-5 pb-16">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
		<div>
			<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
				<ClipboardList class="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
				<span>{i18n.t.forms.title}</span>
			</h1>
		</div>

		<button
			type="button"
			onclick={() => (createModalOpen = true)}
			class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs w-full sm:w-auto"
		>
			<Plus class="w-3.5 h-3.5" />
			<span>{i18n.t.forms.createForm}</span>
		</button>
	</div>

	<!-- Overview Stats Cards -->
	<div class="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.t.forms.totalForms}</span>
			<div class="text-xl font-bold text-slate-900 dark:text-white mt-1">
				{data.formsData.stats.total}
			</div>
		</div>

		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.t.forms.activeForms}</span>
			<div class="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
				{data.formsData.stats.published}
			</div>
		</div>

		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.locale === 'id' ? 'Draf / Tutup' : 'Draft / Closed'}</span>
			<div class="text-xl font-bold text-amber-600 dark:text-amber-400 mt-1">
				{data.formsData.stats.draft + data.formsData.stats.closed}
			</div>
		</div>

		<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
			<span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{i18n.t.forms.totalResponses}</span>
			<div class="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
				{data.formsData.stats.totalResponses}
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
					onclick={() => {
						statusFilter = tab.id;
						applyFilters();
					}}
					class="px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer shrink-0 flex items-center gap-1.5 {statusFilter === tab.id
						? 'bg-indigo-600 text-white shadow-xs'
						: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}"
				>
					<span>{tab.label}</span>
					<span
						class="px-1.5 py-0.2 rounded-md text-[10px] {statusFilter === tab.id
							? 'bg-white/20 text-white'
							: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'} font-bold"
					>
						{tab.count}
					</span>
				</button>
			{/each}
		</div>

		<!-- Search Input -->
		<div class="relative shrink-0 w-full md:w-64">
			<Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
			<input
				type="text"
				bind:value={search}
				onkeydown={(e) => {
					if (e.key === 'Enter') applyFilters();
				}}
				placeholder={i18n.locale === 'id' ? 'Cari judul, deskripsi, slug...' : 'Search title, description, slug...'}
				class="pl-9 pr-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full"
			/>
		</div>
	</div>

	<!-- Forms List -->
	{#if data.formsData.items.length === 0}
		<div class="p-8 sm:p-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 space-y-3">
			<div class="mx-auto w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
				<ClipboardList class="w-5 h-5" />
			</div>
			<h3 class="font-bold text-sm text-slate-800 dark:text-slate-200">
				{i18n.t.forms.noForms}
			</h3>
			<p class="text-xs text-slate-400 max-w-sm mx-auto">
				{search
					? (i18n.locale === 'id' ? 'Tidak ada formulir yang cocok dengan kata kunci pencarian.' : 'No forms matched your search query.')
					: (i18n.locale === 'id' ? 'Mulai buat formulir kustom atau kuesioner survei pertama organisasi Anda sekarang.' : 'Start creating your first custom form or survey questionnaire now.')}
			</p>
			{#if !search}
				<div>
					<button
						type="button"
						onclick={() => (createModalOpen = true)}
						class="mt-1 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
					>
						<Plus class="w-3.5 h-3.5" />
						<span>{i18n.t.forms.createForm}</span>
					</button>
				</div>
			{/if}
		</div>
	{:else}
		<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
			{#each data.formsData.items as item (item.id)}
				{@const badge = getStatusBadge(item.status)}
				<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between gap-4">
					<div class="space-y-3">
						<div class="flex items-center justify-between gap-2">
							<select
								value={item.status}
								onchange={(e) => toggleStatus(item, e.currentTarget.value)}
								class="text-[10px] font-bold py-0.5 px-2 rounded-full border cursor-pointer {badge.bg}"
								title={i18n.locale === 'id' ? 'Klik untuk mengubah status formulir langsung' : 'Click to change status directly'}
							>
								<option value="published" class="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">{i18n.t.forms.published}</option>
								<option value="draft" class="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">{i18n.t.forms.draft}</option>
								<option value="closed" class="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">{i18n.t.forms.closed}</option>
							</select>
							<a
								href="/forms/{item.id}/responses"
								class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 flex items-center gap-1 hover:bg-indigo-100 transition-colors"
								title="Lihat Tanggapan Masuk"
							>
								<Users class="w-3 h-3" />
								<span>{item.responseCount} {i18n.t.forms.responses}</span>
							</a>
						</div>

						<div>
							<h3 class="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 hover:text-indigo-600 transition-colors">
								<a href="/forms/builder/{item.id}">{item.title}</a>
							</h3>
							<p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 min-h-8">
								{item.description || (i18n.locale === 'id' ? '(Tanpa deskripsi tambahan)' : '(No description provided)')}
							</p>
						</div>

						<div class="flex items-center gap-3 text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
							<span class="flex items-center gap-1">
								<Calendar class="w-3 h-3" />
								<span>{formatDate(item.createdAt)}</span>
							</span>
							{#if item.authorName}
								<span class="truncate">• {item.authorName}</span>
							{/if}
						</div>
					</div>

					<!-- Bottom Quick Actions -->
					<div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
						<div class="flex items-center gap-1">
							<a
								href="/forms/builder/{item.id}"
								class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
							>
								<PenLine class="w-3.5 h-3.5" />
								<span>{i18n.locale === 'id' ? 'Perancang' : 'Builder'}</span>
							</a>

							<a
								href="/forms/{item.id}/responses"
								class="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
								title={i18n.locale === 'id' ? 'Analisis Tanggapan' : 'Responses Analytics'}
							>
								<ChartColumn class="w-3.5 h-3.5" />
							</a>

							<button
								type="button"
								onclick={() => copyPublicLink(item.slug)}
								class="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
								title={i18n.t.forms.copyLink}
							>
								<Copy class="w-3.5 h-3.5" />
							</button>

							<a
								href="/f/{item.slug}"
								target="_blank"
								rel="noreferrer"
								class="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
								title={i18n.t.forms.openPublic}
							>
								<ExternalLink class="w-3.5 h-3.5" />
							</a>
						</div>

						<button
							type="button"
							onclick={() => {
								formToDelete = item;
								deleteModalOpen = true;
							}}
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
		{#if data.formsData.totalPages > 1}
			<div class="flex items-center justify-center gap-2 pt-4">
				{#each Array.from({ length: data.formsData.totalPages }, (_, i) => i + 1) as p}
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

<!-- Modal Pembuatan Formulir Baru -->
{#if createModalOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
		role="dialog"
		aria-modal="true"
	>
		<div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
			<div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
				<h3 class="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
					<ClipboardList class="w-4.5 h-4.5 text-indigo-600" />
					<span>{i18n.t.forms.createForm}</span>
				</h3>
				<button
					type="button"
					onclick={() => (createModalOpen = false)}
					class="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<form
				method="POST"
				action="?/create"
				use:enhance={() => {
					isCreating = true;
					return async ({ result, update }) => {
						isCreating = false;
						if (result.type === 'success') {
							toast.success(i18n.locale === 'id' ? 'Formulir baru berhasil dibuat!' : 'New form created!');
							const newId = (result.data as any)?.id;
							createModalOpen = false;
							newTitle = '';
							newDescription = '';
							if (newId) {
								goto(`/forms/builder/${newId}`);
							} else {
								await update();
							}
						} else if (result.type === 'failure') {
							toast.error((result.data as any)?.error || (i18n.locale === 'id' ? 'Gagal membuat formulir.' : 'Failed to create form.'));
						}
					};
				}}
				class="p-5 space-y-3.5"
			>
				<div class="space-y-1">
					<label for="form-title" class="text-xs font-semibold text-slate-700 dark:text-slate-300">
						{i18n.t.forms.formTitle} <span class="text-rose-500">*</span>
					</label>
					<input
						id="form-title"
						type="text"
						name="title"
						required
						bind:value={newTitle}
						placeholder={i18n.locale === 'id' ? 'Contoh: Survei Kepuasan Pelanggan 2026' : 'e.g. Customer Feedback Survey 2026'}
						class="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
					/>
				</div>

				<div class="space-y-1">
					<label for="form-desc" class="text-xs font-semibold text-slate-700 dark:text-slate-300">
						{i18n.t.forms.description} <span class="text-slate-400 font-normal">({i18n.locale === 'id' ? 'Opsional' : 'Optional'})</span>
					</label>
					<textarea
						id="form-desc"
						name="description"
						rows="3"
						bind:value={newDescription}
						placeholder={i18n.locale === 'id' ? 'Berikan pengantar singkat mengenai tujuan pengisian formulir ini...' : 'Brief introduction about the purpose of this questionnaire...'}
						class="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
					></textarea>
				</div>

				<div class="flex justify-end gap-2 pt-2">
					<button
						type="button"
						onclick={() => (createModalOpen = false)}
						class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
					>
						{i18n.t.common.cancel}
					</button>
					<button
						type="submit"
						disabled={isCreating || !newTitle.trim()}
						class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer disabled:opacity-50 shadow-xs flex items-center gap-1.5"
					>
						{#if isCreating}
							<LoaderCircle class="w-3.5 h-3.5 animate-spin" />
							<span>{i18n.locale === 'id' ? 'Membuat...' : 'Creating...'}</span>
						{:else}
							<Plus class="w-3.5 h-3.5" />
							<span>{i18n.locale === 'id' ? 'Buat & Rancang' : 'Create & Design'}</span>
						{/if}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- Modal Konfirmasi Hapus Formulir -->
<ConfirmModal
	open={deleteModalOpen}
	title={i18n.t.forms.deleteConfirmTitle}
	message={i18n.locale === 'id'
		? `Apakah Anda yakin ingin menghapus formulir '${formToDelete?.title}' beserta seluruh ${formToDelete?.responseCount || 0} tanggapan di dalamnya? Tindakan ini tidak dapat dibatalkan.`
		: `Are you sure you want to delete form '${formToDelete?.title}' and all its ${formToDelete?.responseCount || 0} responses? This action cannot be undone.`}
	confirmText={i18n.t.common.delete}
	isDestructive={true}
	onCancel={() => {
		deleteModalOpen = false;
		formToDelete = null;
	}}
	onConfirm={async () => {
		if (!formToDelete) return;
		const fd = new FormData();
		fd.append('id', formToDelete.id);
		const res = await fetch('?/delete', { method: 'POST', body: fd });
		deleteModalOpen = false;
		if (res.ok) {
			toast.success(i18n.locale === 'id' ? 'Formulir berhasil dihapus.' : 'Form deleted successfully.');
			formToDelete = null;
			await invalidateAll();
		} else {
			toast.error(i18n.locale === 'id' ? 'Gagal menghapus formulir.' : 'Failed to delete form.');
		}
	}}
/>
