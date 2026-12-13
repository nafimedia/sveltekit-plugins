<script lang="ts">
	import { RotateCw, X } from '@lucide/svelte';
	import { invalidateAll } from '$app/navigation';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import type { DocumentItemType } from './documentUtils';

	interface Props {
		open?: boolean;
		selectedDoc: DocumentItemType | null;
		onSuccess?: () => void;
	}

	let {
		open = $bindable(false),
		selectedDoc = $bindable(null),
		onSuccess = () => {}
	}: Props = $props();

	let revisionForm = $state({
		newVersion: '',
		changelogNote: '',
		fileUrl: '',
		fileSize: ''
	});

	let isSubmitting = $state(false);

	$effect.pre(() => {
		if (selectedDoc) {
			const currentVer = selectedDoc.version || 'v1.0';
			const match = currentVer.match(/v?(\d+)\.(\d+)/);
			if (match) {
				revisionForm.newVersion = `v${match[1]}.${parseInt(match[2], 10) + 1}`;
			} else {
				revisionForm.newVersion = `${currentVer}.1`;
			}
			revisionForm.changelogNote = '';
			revisionForm.fileUrl = selectedDoc.fileUrl || '';
			revisionForm.fileSize = '';
		}
	});

	async function handleBumpVersion(e: Event) {
		e.preventDefault();
		if (!selectedDoc || !revisionForm.newVersion.trim() || !revisionForm.changelogNote.trim()) {
			toast.error('Nomor versi baru dan catatan revisi wajib diisi.');
			return;
		}

		isSubmitting = true;
		const formData = new FormData();
		formData.append('id', selectedDoc.id);
		formData.append('newVersion', revisionForm.newVersion.trim());
		formData.append('changelogNote', revisionForm.changelogNote.trim());
		if (revisionForm.fileUrl) formData.append('fileUrl', revisionForm.fileUrl.trim());
		if (revisionForm.fileSize) formData.append('fileSize', revisionForm.fileSize.trim());

		try {
			const res = await fetch('?/bumpVersion', { method: 'POST', body: formData });
			const result = await res.json();
			if (result.type === 'success') {
				toast.success(`Versi dokumen berhasil dinaikkan menjadi ${revisionForm.newVersion}.`);
				open = false;
				await invalidateAll();
				onSuccess();
			} else {
				toast.error(result.data?.error || 'Gagal menaikkan versi.');
			}
		} catch (err: unknown) {
			toast.error((err as Error).message || 'Terjadi kesalahan.');
		} finally {
			isSubmitting = false;
		}
	}
</script>

{#if open && selectedDoc}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
		<div class="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
			<div class="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
				<div class="flex items-center gap-2.5">
					<RotateCw class="w-5 h-5 text-emerald-600" />
					<h2 class="text-base font-bold text-slate-900 dark:text-white">
						{i18n.t.documents?.bumpVersion || 'Naikkan Versi'}: {selectedDoc.title}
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

			<form onsubmit={handleBumpVersion} class="p-6 space-y-4">
				<div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
					<p><span class="font-medium text-slate-400">Versi Saat Ini:</span> <strong class="text-slate-900 dark:text-white font-mono">{selectedDoc.version}</strong></p>
					<p><span class="font-medium text-slate-400">Nomor Dokumen:</span> <strong class="text-slate-900 dark:text-white font-mono">{selectedDoc.documentNumber || '-'}</strong></p>
				</div>

				<div>
					<label for="rev_new_ver" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
						{i18n.t.documents?.newVersion || 'Versi Baru'} *
					</label>
					<input
						id="rev_new_ver"
						type="text"
						bind:value={revisionForm.newVersion}
						required
						placeholder="Contoh: v1.1 atau v2.0"
						class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
					/>
				</div>

				<div>
					<label for="rev_notes" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
						{i18n.t.documents?.revisionNote || 'Catatan Revisi'} *
					</label>
					<textarea
						id="rev_notes"
						bind:value={revisionForm.changelogNote}
						rows="3"
						required
						placeholder="Rincian perubahan pasal, pembaruan prosedur teknis, atau penyesuaian regulasi baru..."
						class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
					></textarea>
				</div>

				<div>
					<label for="rev_file_url" class="block text-xs font-semibold uppercase text-slate-500 mb-1">
						Tautan Berkas PDF Baru (Opsional)
					</label>
					<input
						id="rev_file_url"
						type="url"
						bind:value={revisionForm.fileUrl}
						placeholder="https://storage.unupurwokerto.ac.id/docs/sop-01-v2.pdf"
						class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
					/>
				</div>

				<div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
					<button
						type="button"
						onclick={() => (open = false)}
						class="px-4 py-2 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer transition-colors"
					>
						{i18n.t.common?.cancel || 'Batal'}
					</button>
					<button
						type="submit"
						disabled={isSubmitting}
						class="px-5 py-2 text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-sm shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
					>
						{isSubmitting ? (i18n.t.common?.saving || 'Menyimpan...') : 'Simpan Revisi'}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
