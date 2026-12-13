<script lang="ts">
	import {
		BookOpen,
		X,
		FileText,
		Download,
		PenLine,
		Printer,
		Trash,
		RotateCw
	} from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import { type DocumentItemType, formatDateTime } from './documentUtils';

	interface Props {
		open?: boolean;
		selectedDoc: DocumentItemType | null;
		onBumpVersion?: (doc: DocumentItemType) => void;
		onDelete?: (id: string) => void;
		onClose?: () => void;
	}

	let {
		open = $bindable(false),
		selectedDoc = $bindable(null),
		onBumpVersion = () => {},
		onDelete = () => {},
		onClose = () => {}
	}: Props = $props();

	function handleClose() {
		open = false;
		selectedDoc = null;
		onClose();
	}
</script>

{#if open && selectedDoc}
	<div class="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
		<div class="w-full max-w-xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
			<!-- Drawer Header -->
			<div class="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
				<div class="flex items-center gap-2">
					<BookOpen class="w-5 h-5 text-indigo-600" />
					<h3 class="font-bold text-base text-slate-900 dark:text-white truncate">
						Detail Dokumen
					</h3>
				</div>
				<button
					type="button"
					onclick={handleClose}
					class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
					aria-label="Tutup"
				>
					<X class="w-5 h-5" />
				</button>
			</div>

			<!-- Drawer Body -->
			<div class="flex-1 overflow-y-auto p-6 space-y-6">
				<!-- Title Block -->
				<div>
					<div class="flex items-center gap-2 mb-1.5">
						<span class="px-2 py-0.5 rounded text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
							{selectedDoc.version}
						</span>
						<span class="px-2 py-0.5 rounded-full text-xs font-medium {selectedDoc.accessLevel === 'public' ? 'bg-emerald-50 text-emerald-700' : selectedDoc.accessLevel === 'internal' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}">
							{selectedDoc.accessLevel}
						</span>
					</div>
					<h4 class="text-lg font-bold text-slate-900 dark:text-white leading-snug">
						{selectedDoc.title}
					</h4>
					{#if selectedDoc.documentNumber}
						<p class="text-xs font-mono text-slate-400 mt-1">
							Nomor SK: {selectedDoc.documentNumber}
						</p>
					{/if}
				</div>

				<!-- Metadata Grid -->
				<div class="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs">
					<div>
						<span class="text-slate-400 block mb-0.5">Kategori</span>
						<span class="font-semibold text-slate-800 dark:text-slate-200">{selectedDoc.categoryName || '-'}</span>
					</div>
					<div>
						<span class="text-slate-400 block mb-0.5">Departemen Penerbit</span>
						<span class="font-semibold text-slate-800 dark:text-slate-200">{selectedDoc.authorDepartment}</span>
					</div>
					<div>
						<span class="text-slate-400 block mb-0.5">Pejabat Pengesah</span>
						<span class="font-semibold text-slate-800 dark:text-slate-200">{selectedDoc.approvedBy || '-'}</span>
					</div>
					<div>
						<span class="text-slate-400 block mb-0.5">Tanggal Berlaku</span>
						<span class="font-semibold text-slate-800 dark:text-slate-200">{formatDateTime(selectedDoc.effectiveDate)}</span>
					</div>
					<div>
						<span class="text-slate-400 block mb-0.5">Siklus Review</span>
						<span class="font-semibold text-slate-800 dark:text-slate-200">Tiap {selectedDoc.reviewCycleMonths} Bulan</span>
					</div>
					<div>
						<span class="text-slate-400 block mb-0.5">Total Unduhan</span>
						<span class="font-semibold text-slate-800 dark:text-slate-200">{selectedDoc.downloadCount} kali</span>
					</div>
				</div>

				<!-- Changelog & Version History -->
				<div>
					<h5 class="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
						{i18n.t.documents?.changelog || 'Catatan Riwayat Versi'}
					</h5>
					<div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
						{selectedDoc.changelog || 'Belum ada catatan riwayat revisi.'}
					</div>
				</div>

				<!-- File Download & Action Links -->
				{#if selectedDoc.fileUrl}
					<div class="p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/20 flex items-center justify-between">
						<div class="flex items-center gap-3">
							<FileText class="w-6 h-6 text-indigo-600" />
							<div>
								<p class="text-sm font-semibold text-slate-900 dark:text-white">Berkas Resmi Tersedia</p>
								<p class="text-xs text-slate-500">{selectedDoc.fileType} {selectedDoc.fileSize ? `(${selectedDoc.fileSize})` : ''}</p>
							</div>
						</div>
						<a
							href={selectedDoc.fileUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-colors"
						>
							<Download class="w-3.5 h-3.5" />
							<span>Unduh PDF</span>
						</a>
					</div>
				{/if}

				<!-- Action Buttons (Edit & Print) -->
				<div class="flex items-center gap-2 pt-2">
					<a
						href="/documents/{selectedDoc.id}/edit"
						class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition-colors"
					>
						<PenLine class="w-3.5 h-3.5" />
						<span>Edit Naskah Dokumen</span>
					</a>
					<a
						href="/documents/{selectedDoc.id}/print"
						target="_blank"
						class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-xs transition-colors"
					>
						<Printer class="w-3.5 h-3.5 text-indigo-600" />
						<span>Cetak A4 / PDF</span>
					</a>
				</div>
			</div>

			<!-- Drawer Footer -->
			<div class="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
				<button
					type="button"
					onclick={() => onDelete(selectedDoc!.id)}
					class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors cursor-pointer"
				>
					<Trash class="w-4 h-4" />
					<span>Hapus Dokumen</span>
				</button>

				<button
					type="button"
					onclick={() => onBumpVersion(selectedDoc!)}
					class="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-xs cursor-pointer"
				>
					<RotateCw class="w-4 h-4" />
					<span>{i18n.t.documents?.bumpVersion || 'Naikkan Versi'}</span>
				</button>
			</div>
		</div>
	</div>
{/if}
