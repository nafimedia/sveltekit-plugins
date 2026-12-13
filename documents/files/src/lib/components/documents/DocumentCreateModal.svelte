<script lang="ts">
	import { BookOpen, X } from '@lucide/svelte';
	import { invalidateAll } from '$app/navigation';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import type { CategoryItem } from './documentUtils';

	interface Props {
		open?: boolean;
		categories?: CategoryItem[];
		onSuccess?: () => void;
	}

	let {
		open = $bindable(false),
		categories = [],
		onSuccess = () => {}
	}: Props = $props();

	let createForm = $state({
		title: '',
		documentNumber: '',
		categoryId: '',
		version: 'v1.0',
		status: 'effective' as 'draft' | 'under_review' | 'effective' | 'archived',
		accessLevel: 'public' as 'public' | 'internal' | 'restricted',
		authorDepartment: 'UPTSI UNU Purwokerto',
		approvedBy: '',
		effectiveDate: new Date().toISOString().split('T')[0],
		reviewCycleMonths: 12,
		fileUrl: '',
		fileSize: '',
		changelog: 'Penerbitan dokumen pertama.',
		tags: ''
	});

	let isSubmitting = $state(false);

	async function handleCreate(e: Event) {
		e.preventDefault();
		if (!createForm.title.trim()) {
			toast.error('Judul dokumen wajib diisi.');
			return;
		}

		isSubmitting = true;
		const formData = new FormData();
		Object.entries(createForm).forEach(([k, v]) => {
			if (v !== undefined && v !== null) formData.append(k, String(v));
		});

		try {
			const res = await fetch('?/create', { method: 'POST', body: formData });
			const result = await res.json();
			if (result.type === 'success') {
				toast.success('Dokumen baru berhasil ditambahkan.');
				open = false;
				createForm = {
					title: '',
					documentNumber: '',
					categoryId: '',
					version: 'v1.0',
					status: 'effective',
					accessLevel: 'public',
					authorDepartment: 'UPTSI UNU Purwokerto',
					approvedBy: '',
					effectiveDate: new Date().toISOString().split('T')[0],
					reviewCycleMonths: 12,
					fileUrl: '',
					fileSize: '',
					changelog: 'Penerbitan dokumen pertama.',
					tags: ''
				};
				await invalidateAll();
				onSuccess();
			} else {
				toast.error(result.data?.error || 'Gagal menyimpan dokumen.');
			}
		} catch (err: unknown) {
			toast.error((err as Error).message || 'Terjadi kesalahan sistem.');
		} finally {
			isSubmitting = false;
		}
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
		<div class="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
			<div class="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
				<div class="flex items-center gap-2.5">
					<BookOpen class="w-5 h-5 text-indigo-600" />
					<h2 class="text-base font-bold text-slate-900 dark:text-white">
						{i18n.t.documents?.addDocument || 'Tambah Dokumen'}
					</h2>
				</div>
				<button
					type="button"
					onclick={() => (open = false)}
					class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<form onsubmit={handleCreate} class="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
				<div>
					<label for="create_doc_title" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
						{i18n.t.documents?.documentTitle || 'Judul Dokumen'} *
					</label>
					<input
						id="create_doc_title"
						type="text"
						bind:value={createForm.title}
						required
						placeholder="Contoh: SOP Penanganan Insiden Jaringan & Server Down"
						class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
					/>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label for="create_doc_num" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
							{i18n.t.documents?.docNumber || 'Nomor Dokumen'}
						</label>
						<input
							id="create_doc_num"
							type="text"
							bind:value={createForm.documentNumber}
							placeholder="Contoh: 01/UNU-PWT.14/SOP/2026"
							class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
						/>
					</div>

					<div>
						<label for="create_doc_cat" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
							{i18n.t.documents?.category || 'Kategori Dokumen'}
						</label>
						<select
							id="create_doc_cat"
							bind:value={createForm.categoryId}
							class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
						>
							<option value="">Pilih Kategori Dokumen</option>
							{#each categories as cat (cat.id)}
								<option value={cat.id}>{cat.name}</option>
							{/each}
						</select>
					</div>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
					<div>
						<label for="create_doc_ver" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
							{i18n.t.documents?.version || 'Versi'}
						</label>
						<input
							id="create_doc_ver"
							type="text"
							bind:value={createForm.version}
							placeholder="v1.0"
							class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
						/>
					</div>

					<div>
						<label for="create_doc_access" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
							{i18n.t.documents?.accessLevel || 'Tingkat Akses'}
						</label>
						<select
							id="create_doc_access"
							bind:value={createForm.accessLevel}
							class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
						>
							<option value="public">{i18n.t.documents?.accessPublic || 'Publik'}</option>
							<option value="internal">{i18n.t.documents?.accessInternal || 'Internal'}</option>
							<option value="restricted">{i18n.t.documents?.accessRestricted || 'Terbatas'}</option>
						</select>
					</div>

					<div>
						<label for="create_doc_status" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
							{i18n.t.common?.status || 'Status'}
						</label>
						<select
							id="create_doc_status"
							bind:value={createForm.status}
							class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
						>
							<option value="effective">{i18n.t.documents?.statusEffective || 'Berlaku Efektif'}</option>
							<option value="draft">{i18n.t.documents?.statusDraft || 'Draf / Rancangan'}</option>
							<option value="under_review">{i18n.t.documents?.statusUnderReview || 'Dalam Review'}</option>
							<option value="archived">{i18n.t.documents?.statusArchived || 'Diarsipkan'}</option>
						</select>
					</div>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label for="create_doc_dept" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
							{i18n.t.documents?.authorDept || 'Departemen / Unit'}
						</label>
						<input
							id="create_doc_dept"
							type="text"
							bind:value={createForm.authorDepartment}
							class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
						/>
					</div>

					<div>
						<label for="create_doc_approved" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
							{i18n.t.documents?.approvedBy || 'Disahkan Oleh'}
						</label>
						<input
							id="create_doc_approved"
							type="text"
							bind:value={createForm.approvedBy}
							placeholder="Nama Pejabat / Rektor / Ka. UPTSI"
							class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
						/>
					</div>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label for="create_doc_date" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
							{i18n.t.documents?.effectiveDate || 'Tanggal Berlaku'}
						</label>
						<input
							id="create_doc_date"
							type="date"
							bind:value={createForm.effectiveDate}
							class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
						/>
					</div>

					<div>
						<label for="create_doc_cycle" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
							{i18n.t.documents?.reviewCycle || 'Siklus Review (Bulan)'}
						</label>
						<input
							id="create_doc_cycle"
							type="number"
							bind:value={createForm.reviewCycleMonths}
							min="1"
							max="60"
							class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
						/>
					</div>
				</div>

				<div>
					<label for="create_doc_file_url" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
						{i18n.t.documents?.fileUrl || 'Tautan Berkas'} (Tautan Berkas PDF)
					</label>
					<input
						id="create_doc_file_url"
						type="url"
						bind:value={createForm.fileUrl}
						placeholder="https://storage.unupurwokerto.ac.id/docs/sop-01.pdf"
						class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
					/>
				</div>

				<div>
					<label for="create_doc_changelog" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
						{i18n.t.documents?.changelog || 'Catatan Rilis'}
					</label>
					<textarea
						id="create_doc_changelog"
						bind:value={createForm.changelog}
						rows="2"
						placeholder="Catatan mengenai isi dan konteks penerbitan dokumen"
						class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
					></textarea>
				</div>

				<div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
					<button
						type="button"
						onclick={() => (open = false)}
						class="px-4 py-2 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
					>
						{i18n.t.common?.cancel || 'Batal'}
					</button>
					<button
						type="submit"
						disabled={isSubmitting}
						class="px-5 py-2 text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-sm shadow-indigo-600/20 disabled:opacity-50 cursor-pointer"
					>
						{isSubmitting ? (i18n.t.common?.saving || 'Menyimpan...') : (i18n.t.common?.save || 'Simpan')}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
