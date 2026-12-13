<script lang="ts">
	import type { PageData } from './$types';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from '$lib/stores/toast.svelte';
	import CertificatePreview from '$lib/components/certificates/CertificatePreview.svelte';
	import SignaturePad from '$lib/components/certificates/SignaturePad.svelte';
	import ImageUpload from '$lib/components/certificates/ImageUpload.svelte';
	import TablePagination from '$lib/components/ui/TablePagination.svelte';
	import type { CertificateTemplate, IssuedCertificate } from '$lib/server/db/schema';
	import {
		Award,
		ShieldCheck,
		FileCheck,
		Printer,
		Plus,
		Search,
		Eye,
		Ban,
		Layers,
		Check,
		RotateCcw,
		Trash,
		ExternalLink,
		X,
		Users,
		RectangleHorizontal,
		RectangleVertical,
		PenLine,
		Stamp
	} from '@lucide/svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const isTemplatesView = $derived(page.url.searchParams.get('tab') === 'templates');

	// Modals state
	let isIssueModalOpen = $state(false);
	let isBulkModalOpen = $state(false);
	let previewCertData = $state<{ certificate: IssuedCertificate; template: CertificateTemplate } | null>(null);
	let revokeTargetCert = $state<IssuedCertificate | null>(null);

	// Submitting states for form buttons
	let isSubmittingIssue = $state(false);
	let isSubmittingBulk = $state(false);
	let isSubmittingTemplate = $state(false);
	let isSubmittingRevoke = $state(false);

	// Template Modal State (Create & Edit)
	let templateModalState = $state<{
		isOpen: boolean;
		isEditing: boolean;
		templateId: string;
		title: string;
		description: string;
		layout: 'landscape' | 'portrait';
		theme: 'modern_emerald' | 'classic_navy';
		issuerName: string;
		logoUrl: string | null;
		signerName: string;
		signerTitle: string;
		signerIdNumber: string;
		signatureUrl: string | null;
		enableSecondSigner: boolean;
		secondSignerName: string;
		secondSignerTitle: string;
		secondSignerIdNumber: string;
		secondSignatureUrl: string | null;
		stampUrl: string | null;
		credentialTitle: string;
		defaultTemplateText: string;
		activeTab: 'general' | 'signer1' | 'signer2' | 'stamp';
	}>({
		isOpen: false,
		isEditing: false,
		templateId: '',
		title: '',
		description: '',
		layout: 'landscape',
		theme: 'modern_emerald',
		issuerName: '',
		logoUrl: null,
		signerName: '',
		signerTitle: '',
		signerIdNumber: '',
		signatureUrl: null,
		enableSecondSigner: false,
		secondSignerName: '',
		secondSignerTitle: '',
		secondSignerIdNumber: '',
		secondSignatureUrl: null,
		stampUrl: null,
		credentialTitle: '',
		defaultTemplateText: '',
		activeTab: 'general'
	});

	function openCreateTemplate() {
		templateModalState = {
			isOpen: true,
			isEditing: false,
			templateId: '',
			title: '',
			description: '',
			layout: 'landscape',
			theme: 'modern_emerald',
			issuerName: '',
			logoUrl: null,
			signerName: '',
			signerTitle: '',
			signerIdNumber: '',
			signatureUrl: null,
			enableSecondSigner: false,
			secondSignerName: '',
			secondSignerTitle: '',
			secondSignerIdNumber: '',
			secondSignatureUrl: null,
			stampUrl: null,
			credentialTitle: '',
			defaultTemplateText: '',
			activeTab: 'general'
		};
	}

	function openEditTemplate(tpl: CertificateTemplate) {
		templateModalState = {
			isOpen: true,
			isEditing: true,
			templateId: tpl.id,
			title: tpl.title,
			description: tpl.description || '',
			layout: tpl.layout,
			theme: (tpl.theme as 'modern_emerald' | 'classic_navy') || 'modern_emerald',
			issuerName: tpl.issuerName,
			logoUrl: tpl.logoUrl || null,
			signerName: tpl.signerName,
			signerTitle: tpl.signerTitle,
			signerIdNumber: tpl.signerIdNumber || '',
			signatureUrl: tpl.signatureUrl || null,
			enableSecondSigner: !!tpl.enableSecondSigner,
			secondSignerName: tpl.secondSignerName || '',
			secondSignerTitle: tpl.secondSignerTitle || '',
			secondSignerIdNumber: tpl.secondSignerIdNumber || '',
			secondSignatureUrl: tpl.secondSignatureUrl || null,
			stampUrl: tpl.stampUrl || null,
			credentialTitle: tpl.credentialTitle,
			defaultTemplateText: tpl.defaultTemplateText || '',
			activeTab: 'general'
		};
	}

	// Search and filter binding
	let searchTerm = $state('');
	let selectedStatus = $state('all');

	// Form bindings for single issue
	let issueForm = $state({
		templateId: '',
		recipientName: '',
		recipientEmail: '',
		recipientIdentifier: '',
		courseOrEventName: '',
		achievementText: '',
		issueDate: new Date().toISOString().slice(0, 10)
	});

	// Form bindings for bulk issue
	let bulkForm = $state({
		templateId: '',
		courseOrEventName: '',
		issueDate: new Date().toISOString().slice(0, 10),
		rawRecipients: ''
	});

	$effect.pre(() => {
		searchTerm = data.filters.search || '';
		selectedStatus = data.filters.status || 'all';
		if (!issueForm.templateId && data.templates[0]?.id) {
			issueForm.templateId = data.templates[0].id;
		}
		if (!bulkForm.templateId && data.templates[0]?.id) {
			bulkForm.templateId = data.templates[0].id;
		}
	});



	function handleSearchSubmit(e: Event) {
		e.preventDefault();
		const params = new URLSearchParams();
		if (searchTerm) params.set('search', searchTerm);
		if (selectedStatus && selectedStatus !== 'all') params.set('status', selectedStatus);
		goto(`?${params.toString()}`, { keepFocus: true });
	}

	function openPreview(cert: IssuedCertificate, tpl: CertificateTemplate | null) {
		if (!tpl) {
			toast.error('Template sertifikat tidak ditemukan.');
			return;
		}
		previewCertData = { certificate: cert, template: tpl };
	}

	function formatDate(d: string | null | undefined): string {
		if (!d) return '-';
		return new Date(d).toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		});
	}
</script>

<div class="space-y-5">
	{#if !isTemplatesView}
		<!-- Page Header for Issued Certificates -->
		<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
			<div>
				<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
					<Award class="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
					<span>Sertifikat Digital Diterbitkan</span>
				</h1>
			</div>

			<!-- Action Buttons -->
			<div class="flex items-center gap-2 flex-wrap">
				<button
					type="button"
					onclick={() => (isBulkModalOpen = true)}
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer flex items-center gap-1.5"
				>
					<Users class="w-3.5 h-3.5" />
					<span>Terbitkan Massal</span>
				</button>
				<button
					type="button"
					onclick={() => (isIssueModalOpen = true)}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
				>
					<Plus class="w-3.5 h-3.5" />
					<span>Terbitkan Sertifikat</span>
				</button>
			</div>
		</div>

		<!-- KPI Summary Cards -->
		<div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
			<!-- KPI 1: Total Diterbitkan -->
			<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between">
				<div>
					<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Diterbitkan</p>
					<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
						{data.stats.totalIssued}
					</p>
				</div>
				<div class="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
					<Award class="w-5 h-5" />
				</div>
			</div>

			<!-- KPI 2: Sertifikat Valid -->
			<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between">
				<div>
					<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sertifikat Sah (Valid)</p>
					<p class="text-xl sm:text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 mt-1">
						{data.stats.validCount}
					</p>
				</div>
				<div class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
					<ShieldCheck class="w-5 h-5" />
				</div>
			</div>

			<!-- KPI 3: Template Desain -->
			<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between">
				<div>
					<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Template Aktif</p>
					<p class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
						{data.stats.templateCount}
					</p>
				</div>
				<div class="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
					<Layers class="w-5 h-5" />
				</div>
			</div>

			<!-- KPI 4: Dicabut (Revoked) -->
			<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex items-center justify-between">
				<div>
					<p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sertifikat Dicabut</p>
					<p class="text-xl sm:text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400 mt-1">
						{data.stats.revokedCount}
					</p>
				</div>
				<div class="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
					<Ban class="w-5 h-5" />
				</div>
			</div>
		</div>
		<!-- Filter Bar -->
		<div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
			<form onsubmit={handleSearchSubmit} class="flex flex-col sm:flex-row items-center justify-between gap-2.5">
				<div class="relative w-full sm:w-80">
					<Search class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
					<input
						type="text"
						bind:value={searchTerm}
						placeholder="Cari nama penerima, no sertifikat, kegiatan..."
						class="w-full py-1.5 pl-8 pr-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
					/>
				</div>

				<div class="flex items-center gap-2 w-full sm:w-auto justify-end">
					<select
						bind:value={selectedStatus}
						onchange={handleSearchSubmit}
						class="py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer"
					>
						<option value="all">Semua Status</option>
						<option value="valid">Sah (Valid)</option>
						<option value="revoked">Dicabut (Revoked)</option>
					</select>
					<button
						type="submit"
						class="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white shadow-xs transition-colors cursor-pointer"
					>
						Terapkan
					</button>
				</div>
			</form>
		</div>

		<!-- Certificates Table -->
		<div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
			<div class="overflow-x-auto">
				<table class="w-full text-left border-collapse">
					<thead>
						<tr class="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
							<th class="w-12 text-center text-slate-500 dark:text-slate-400 font-semibold text-[11px] uppercase tracking-wider py-2.5 px-3">No</th>
							<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">No Sertifikat</th>
							<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">Nama Penerima</th>
							<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">Kegiatan / Program</th>
							<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">Tanggal Terbit</th>
							<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3">Status</th>
							<th class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 py-2.5 px-3 text-right">Aksi</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
						{#if data.certsData.items.length === 0}
							<tr>
								<td colspan="7" class="py-12 text-center">
									<Award class="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
									<p class="text-xs font-medium text-slate-600 dark:text-slate-400">Belum ada sertifikat digital yang diterbitkan.</p>
									<p class="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Klik tombol "Terbitkan Sertifikat" untuk mulai membuat dokumen resmi pertama.</p>
								</td>
							</tr>
						{:else}
							{#each data.certsData.items as row, idx}
								<tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
									<td class="w-12 text-center text-slate-400 dark:text-slate-500 font-medium text-xs py-2.5 px-3">
										{(data.certsData.page - 1) * data.certsData.limit + idx + 1}
									</td>
									<td class="py-2.5 px-3 whitespace-nowrap font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
										{row.certificate.certificateNumber}
									</td>
									<td class="py-2.5 px-3 text-xs font-bold text-slate-900 dark:text-white">
										{row.certificate.recipientName}
										{#if row.certificate.recipientIdentifier}
											<span class="text-[10px] font-normal text-slate-400 font-mono block">ID: {row.certificate.recipientIdentifier}</span>
										{/if}
									</td>
									<td class="py-2.5 px-3 text-xs text-slate-700 dark:text-slate-300">
										{row.certificate.courseOrEventName}
									</td>
									<td class="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
										{formatDate(row.certificate.issueDate)}
									</td>
									<td class="py-2.5 px-3 whitespace-nowrap">
										{#if row.certificate.status === 'valid'}
											<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
												Sah / Valid
											</span>
										{:else if row.certificate.status === 'revoked'}
											<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-500/10 text-rose-600 dark:text-rose-400" title={row.certificate.revokedReason || ''}>
												Dicabut
											</span>
										{:else}
											<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400">
												Kedaluwarsa
											</span>
										{/if}
									</td>
									<td class="py-2.5 px-3 text-right whitespace-nowrap">
										<div class="flex items-center justify-end gap-1.5">
											<button
												type="button"
												onclick={() => openPreview(row.certificate, row.template)}
												class="px-2 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer flex items-center gap-1"
												title="Pratinjau & Cetak"
											>
												<Printer class="w-3.5 h-3.5" />
												<span>Cetak</span>
											</button>
											<a
												href={`/verify/${row.certificate.verificationCode}`}
												target="_blank"
												rel="noreferrer"
												class="p-1 rounded-md text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
												title="Buka Halaman Verifikasi Publik"
											>
												<ExternalLink class="w-3.5 h-3.5" />
											</a>
											{#if row.certificate.status === 'valid'}
												<button
													type="button"
													onclick={() => (revokeTargetCert = row.certificate)}
													class="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
													title="Cabut Sertifikat"
												>
													<Ban class="w-3.5 h-3.5" />
												</button>
											{/if}
										</div>
									</td>
								</tr>
							{/each}
						{/if}
					</tbody>
				</table>
			</div>
			<TablePagination
				totalItems={data.certsData.total}
				currentPage={data.certsData.page}
				pageSize={data.certsData.limit}
				showPageSizeSelector={false}
				onPageChange={(nextPage) => {
					const params = new URLSearchParams(page.url.searchParams);
					params.set('page', String(nextPage));
					goto(`?${params.toString()}`);
				}}
			/>
		</div>
	{:else}
		<!-- Templates View Header -->
		<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
			<div>
				<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
					<Layers class="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
					<span>Template Dokumen Sertifikat</span>
				</h1>
			</div>

			<button
				type="button"
				onclick={openCreateTemplate}
				class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
			>
				<Plus class="w-3.5 h-3.5" />
				<span>Buat Template Baru</span>
			</button>
		</div>

		{#if data.templates.length === 0}
			<div class="p-12 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
				<div class="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
					<Layers class="w-6 h-6" />
				</div>
				<div>
					<h3 class="text-sm font-bold text-slate-900 dark:text-white">Belum Ada Template Sertifikat</h3>
					<p class="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
						Belum ada template yang tersimpan di basis data. Silakan rancang template pertama Anda untuk mulai menerbitkan sertifikat resmi.
					</p>
				</div>
				<button
					type="button"
					onclick={openCreateTemplate}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer inline-flex items-center gap-1.5"
				>
					<Plus class="w-3.5 h-3.5" />
					<span>Buat Template Baru</span>
				</button>
			</div>
		{:else}
			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
				{#each data.templates as tpl}
					<div class="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col justify-between">
						<div class="space-y-2.5">
							<div class="flex items-center justify-between flex-wrap gap-1.5">
								<div class="flex items-center gap-1.5 flex-wrap">
									<span class="px-2 py-0.5 rounded-md text-[10px] font-medium flex items-center gap-1 {tpl.layout === 'portrait' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800' : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'}">
										{#if tpl.layout === 'portrait'}
											<RectangleVertical class="w-3 h-3" />
											<span>Portrait</span>
										{:else}
											<RectangleHorizontal class="w-3 h-3" />
											<span>Landscape</span>
										{/if}
									</span>

									<span class="px-2 py-0.5 rounded-md text-[10px] font-medium {tpl.enableSecondSigner ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800' : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'}">
										{tpl.enableSecondSigner ? '2 Penandatangan' : '1 Penandatangan'}
									</span>

									{#if tpl.stampUrl}
										<span class="px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
											<Stamp class="w-2.5 h-2.5" />
											<span>Cap Resmi</span>
										</span>
									{/if}
								</div>
								<span class="text-[10px] text-slate-400">{formatDate(tpl.createdAt as any)}</span>
							</div>

							<h3 class="text-sm font-bold text-slate-900 dark:text-white tracking-tight">{tpl.title}</h3>
							<p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{tpl.description || 'Tidak ada deskripsi'}</p>

							<div class="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
								<p><strong class="text-slate-900 dark:text-white">Penerbit:</strong> {tpl.issuerName}</p>
								<p>
									<strong class="text-slate-900 dark:text-white">Penandatangan 1:</strong> {tpl.signerName} ({tpl.signerTitle})
									{#if tpl.signerIdNumber}
										<span class="text-[10px] font-mono text-slate-500">[{tpl.signerIdNumber}]</span>
									{/if}
								</p>
								{#if tpl.enableSecondSigner && tpl.secondSignerName}
									<p>
										<strong class="text-slate-900 dark:text-white">Penandatangan 2:</strong> {tpl.secondSignerName} ({tpl.secondSignerTitle || '-'})
										{#if tpl.secondSignerIdNumber}
											<span class="text-[10px] font-mono text-slate-500">[{tpl.secondSignerIdNumber}]</span>
										{/if}
									</p>
								{/if}
							</div>
						</div>

						<div class="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
							<button
								type="button"
								onclick={() => openEditTemplate(tpl)}
								class="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer"
							>
								<PenLine class="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
								<span>Edit Template</span>
							</button>

							<form
								method="POST"
								action="?/deleteTemplate"
								use:enhance={() => {
									return async ({ result, update }) => {
										if (result.type === 'success') {
											toast.success((result.data as any)?.message || 'Template berhasil dihapus.');
											await update();
										} else if (result.type === 'failure') {
											toast.error((result.data as any)?.error || 'Gagal menghapus template.');
										}
									};
								}}
							>
								<input type="hidden" name="id" value={tpl.id} />
								<button
									type="submit"
									class="text-xs text-rose-600 hover:text-rose-500 font-medium cursor-pointer flex items-center gap-1 p-1 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md transition-colors"
									title="Hapus template"
									onclick={(e) => {
										if (!confirm(`Hapus template "${tpl.title}"?`)) {
											e.preventDefault();
										}
									}}
								>
									<Trash class="w-3.5 h-3.5" />
									<span>Hapus</span>
								</button>
							</form>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>

<!-- MODAL: Terbitkan Sertifikat Tunggal -->
{#if isIssueModalOpen}
	<div class="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
		<div class="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 animate-in fade-in duration-200">
			<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
				<h3 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
					<Award class="w-4 h-4 text-indigo-600" />
					<span>Terbitkan Sertifikat Baru</span>
				</h3>
				<button type="button" onclick={() => (isIssueModalOpen = false)} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
					<X class="w-4 h-4" />
				</button>
			</div>

			<form
				method="POST"
				action="?/issue"
				use:enhance={() => {
					isSubmittingIssue = true;
					return async ({ result, update }) => {
						isSubmittingIssue = false;
						if (result.type === 'success') {
							toast.success((result.data as any)?.message || 'Sertifikat berhasil diterbitkan!');
							isIssueModalOpen = false;
							issueForm.recipientName = '';
							issueForm.recipientEmail = '';
							issueForm.recipientIdentifier = '';
							issueForm.courseOrEventName = '';
							issueForm.achievementText = '';
							await update();
						} else if (result.type === 'failure') {
							toast.error((result.data as any)?.error || 'Gagal menerbitkan sertifikat.');
						}
					};
				}}
				class="space-y-3.5 pt-4"
			>
				{#if data.templates.length === 0}
					<div class="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200 space-y-2">
						<p class="font-semibold">Belum Ada Template Sertifikat</p>
						<p class="text-[11px] leading-relaxed">
							Anda perlu membuat minimal satu template sertifikat terlebih dahulu sebelum dapat menerbitkan sertifikat resmi.
						</p>
						<button
							type="button"
							onclick={() => {
								isIssueModalOpen = false;
								openCreateTemplate();
							}}
							class="px-2.5 py-1 rounded-md text-[11px] font-medium bg-amber-600 hover:bg-amber-500 text-white cursor-pointer inline-flex items-center gap-1"
						>
							<Plus class="w-3 h-3" />
							<span>Buat Template Sekarang</span>
						</button>
					</div>
				{:else}
					<div>
						<label for="templateId" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Pilih Template *</label>
						<select
							id="templateId"
							name="templateId"
							required
							bind:value={issueForm.templateId}
							class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
						>
							{#each data.templates as tpl}
								<option value={tpl.id}>{tpl.title} ({tpl.issuerName})</option>
							{/each}
						</select>
					</div>
				{/if}

				<div>
					<label for="recipientName" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Nama Lengkap Penerima *</label>
					<input
						id="recipientName"
						type="text"
						name="recipientName"
						required
						bind:value={issueForm.recipientName}
						placeholder="Contoh: Muhammad Rian Pratama, S.Kom."
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
					/>
				</div>

				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="recipientIdentifier" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Nomor Identitas (NIM/NIK)</label>
						<input
							id="recipientIdentifier"
							type="text"
							name="recipientIdentifier"
							bind:value={issueForm.recipientIdentifier}
							placeholder="2026100892"
							class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
						/>
					</div>
					<div>
						<label for="recipientEmail" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Email Penerima</label>
						<input
							id="recipientEmail"
							type="email"
							name="recipientEmail"
							bind:value={issueForm.recipientEmail}
							placeholder="rian@example.com"
							class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
						/>
					</div>
				</div>

				<div>
					<label for="courseOrEventName" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Nama Kegiatan / Program Pelatihan *</label>
					<input
						id="courseOrEventName"
						type="text"
						name="courseOrEventName"
						required
						bind:value={issueForm.courseOrEventName}
						placeholder="Workshop Fullstack Web Architecture & SvelteKit 5"
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
					/>
				</div>

				<div>
					<label for="issueDate" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Tanggal Terbit</label>
					<input
						id="issueDate"
						type="date"
						name="issueDate"
						bind:value={issueForm.issueDate}
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
					/>
				</div>

				<div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
					<button
						type="button"
						onclick={() => (isIssueModalOpen = false)}
						class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
					>
						Batal
					</button>
					<button
						type="submit"
						disabled={isSubmittingIssue || data.templates.length === 0}
						class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer disabled:opacity-50"
					>
						{isSubmittingIssue ? 'Menerbitkan...' : 'Terbitkan Sekarang'}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- MODAL: Terbitkan Sertifikat Massal -->
{#if isBulkModalOpen}
	<div class="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
		<div class="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 animate-in fade-in duration-200">
			<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
				<h3 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
					<Users class="w-4 h-4 text-indigo-600" />
					<span>Penerbitan Massal Sertifikat</span>
				</h3>
				<button type="button" onclick={() => (isBulkModalOpen = false)} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
					<X class="w-4 h-4" />
				</button>
			</div>

			<form
				method="POST"
				action="?/bulkIssue"
				use:enhance={() => {
					isSubmittingBulk = true;
					return async ({ result, update }) => {
						isSubmittingBulk = false;
						if (result.type === 'success') {
							toast.success((result.data as any)?.message || 'Berhasil menerbitkan sertifikat massal!');
							isBulkModalOpen = false;
							bulkForm.rawRecipients = '';
							bulkForm.courseOrEventName = '';
							await update();
						} else if (result.type === 'failure') {
							toast.error((result.data as any)?.error || 'Gagal menerbitkan sertifikat massal.');
						}
					};
				}}
				class="space-y-3.5 pt-4"
			>
				{#if data.templates.length === 0}
					<div class="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200 space-y-2">
						<p class="font-semibold">Belum Ada Template Sertifikat</p>
						<p class="text-[11px] leading-relaxed">
							Anda perlu membuat minimal satu template sertifikat terlebih dahulu sebelum dapat menerbitkan sertifikat massal.
						</p>
						<button
							type="button"
							onclick={() => {
								isBulkModalOpen = false;
								openCreateTemplate();
							}}
							class="px-2.5 py-1 rounded-md text-[11px] font-medium bg-amber-600 hover:bg-amber-500 text-white cursor-pointer inline-flex items-center gap-1"
						>
							<Plus class="w-3 h-3" />
							<span>Buat Template Sekarang</span>
						</button>
					</div>
				{:else}
					<div>
						<label for="bulkTemplateId" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Pilih Template *</label>
						<select
							id="bulkTemplateId"
							name="templateId"
							required
							bind:value={bulkForm.templateId}
							class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
						>
							{#each data.templates as tpl}
								<option value={tpl.id}>{tpl.title}</option>
							{/each}
						</select>
					</div>
				{/if}

				<div>
					<label for="bulkCourseOrEventName" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Nama Kegiatan / Program *</label>
					<input
						id="bulkCourseOrEventName"
						type="text"
						name="courseOrEventName"
						required
						bind:value={bulkForm.courseOrEventName}
						placeholder="Seminar Nasional Teknologi & AI 2026"
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
					/>
				</div>

				<div>
					<label for="rawRecipients" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Daftar Penerima (Satu baris per penerima) *</label>
					<p class="text-[10px] text-slate-400 mb-1.5">Format: <code>Nama Penerima, Email (opsional), NIM/NIK (opsional)</code></p>
					<textarea
						id="rawRecipients"
						name="rawRecipients"
						rows="6"
						required
						bind:value={bulkForm.rawRecipients}
						placeholder="Budi Santoso, budi@mail.com, 202601&#10;Siti Aminah, siti@mail.com, 202602&#10;Andi Wijaya"
						class="w-full p-2.5 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
					></textarea>
				</div>

				<div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
					<button
						type="button"
						onclick={() => (isBulkModalOpen = false)}
						class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
					>
						Batal
					</button>
					<button
						type="submit"
						disabled={isSubmittingBulk || data.templates.length === 0}
						class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer disabled:opacity-50"
					>
						{isSubmittingBulk ? 'Memproses...' : 'Terbitkan Massal'}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- MODAL: Buat / Edit Template Sertifikat -->
{#if templateModalState.isOpen}
	<div class="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
		<div class="relative w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xl z-10 animate-in fade-in duration-200 my-8">
			<!-- Header Modal -->
			<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
				<div class="flex items-center gap-2">
					<div class="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
						<Layers class="w-4 h-4" />
					</div>
					<div>
						<h3 class="text-sm font-bold text-slate-900 dark:text-white">
							{templateModalState.isEditing ? 'Edit Template Sertifikat' : 'Buat Template Sertifikat Baru'}
						</h3>
						<p class="text-[11px] text-slate-500">Konfigurasi tata letak, penandatangan, logo, dan stempel resmi</p>
					</div>
				</div>
				<button
					type="button"
					onclick={() => (templateModalState.isOpen = false)}
					class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Navigation Tabs Inside Modal -->
			<div class="flex items-center gap-1 mt-3 p-1 bg-slate-100 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs font-medium overflow-x-auto">
				<button
					type="button"
					onclick={() => (templateModalState.activeTab = 'general')}
					class="px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer {templateModalState.activeTab === 'general'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs font-semibold'
						: 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
				>
					<span>1. Lembaga & Tampilan</span>
				</button>
				<button
					type="button"
					onclick={() => (templateModalState.activeTab = 'signer1')}
					class="px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer {templateModalState.activeTab === 'signer1'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs font-semibold'
						: 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
				>
					<span>2. Penandatangan Utama</span>
				</button>
				<button
					type="button"
					onclick={() => (templateModalState.activeTab = 'signer2')}
					class="px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer {templateModalState.activeTab === 'signer2'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs font-semibold'
						: 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
				>
					<span>3. Pihak Ke-2 (Opsional)</span>
					{#if templateModalState.enableSecondSigner}
						<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
					{/if}
				</button>
				<button
					type="button"
					onclick={() => (templateModalState.activeTab = 'stamp')}
					class="px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer {templateModalState.activeTab === 'stamp'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs font-semibold'
						: 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
				>
					<span>4. Stempel & Format</span>
				</button>
			</div>

			<form
				method="POST"
				action={templateModalState.isEditing ? '?/updateTemplate' : '?/createTemplate'}
				use:enhance={() => {
					isSubmittingTemplate = true;
					return async ({ result, update }) => {
						isSubmittingTemplate = false;
						if (result.type === 'success') {
							toast.success(
								(result.data as any)?.message ||
								(templateModalState.isEditing ? 'Template sertifikat berhasil diperbarui!' : 'Template sertifikat baru berhasil disimpan!')
							);
							templateModalState.isOpen = false;
							await update();
						} else if (result.type === 'failure') {
							toast.error((result.data as any)?.error || 'Gagal menyimpan template.');
						}
					};
				}}
				class="space-y-4 pt-3"
			>
				{#if templateModalState.isEditing}
					<input type="hidden" name="id" value={templateModalState.templateId} />
				{/if}

				<!-- TAB 1: INFORMASI LEMBAGA & TAMPILAN -->
				<div class="space-y-3 animate-in fade-in duration-150" class:hidden={templateModalState.activeTab !== 'general'}>
					<div>
						<label for="templateTitle" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Judul / Nama Template *</label>
						<input
							id="templateTitle"
							type="text"
							name="title"
							required
							bind:value={templateModalState.title}
							placeholder="Contoh: Sertifikat Pelatihan Keahlian Digital"
							class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
						/>
					</div>

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
						<div>
							<label for="issuerName" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Institusi / Lembaga Penerbit *</label>
							<input
								id="issuerName"
								type="text"
								name="issuerName"
								required
								bind:value={templateModalState.issuerName}
								placeholder="Contoh: Lembaga Sertifikasi Profesi / Universitas / Perusahaan"
								class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
							/>
						</div>

						<div>
							<label for="credentialTitle" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Tajuk Dokumen (Heading Sertifikat)</label>
							<input
								id="credentialTitle"
								type="text"
								name="credentialTitle"
								bind:value={templateModalState.credentialTitle}
								placeholder="Contoh: SERTIFIKAT KOMPETENSI / KELULUSAN / APRESIASI"
								class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
							/>
						</div>
					</div>

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
						<div>
							<label for="templateLayout" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Orientasi Kertas A4 *</label>
							<select
								id="templateLayout"
								name="layout"
								bind:value={templateModalState.layout}
								class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
							>
								<option value="landscape">Landscape (Mendatar - Standar A4)</option>
								<option value="portrait">Portrait (Tegak - Vertikal A4)</option>
							</select>
						</div>

						<div>
							<label for="templateTheme" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Tema Desain Visual *</label>
							<select
								id="templateTheme"
								name="theme"
								bind:value={templateModalState.theme}
								class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
							>
								<option value="modern_emerald">Modern Emerald (Aksen Gelombang Hijau-Emas & Kaligrafi - Standar Universitas)</option>
								<option value="classic_navy">Classic Navy & Gold (Garis Ganda Formal - Asosiasi / Lembaga)</option>
							</select>
						</div>
					</div>

					<div>
						<label for="templateDesc" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Deskripsi Singkat (Opsional)</label>
						<input
							id="templateDesc"
							type="text"
							name="description"
							bind:value={templateModalState.description}
							placeholder="Digunakan untuk kegiatan seminar dan kelulusan..."
							class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
						/>
					</div>

					<!-- Logo Institusi -->
					<ImageUpload
						id="logoUrl"
						name="logoUrl"
						label="Logo Institusi / Lambang Lembaga"
						helperText="Akan ditampilkan di atas tajuk dokumen (format PNG transparan disarankan)"
						bind:value={templateModalState.logoUrl}
						maxHeightClass="max-h-12"
					/>
				</div>

				<!-- TAB 2: PENANDATANGAN UTAMA (PIHAK 1) -->
				<div class="space-y-3 animate-in fade-in duration-150" class:hidden={templateModalState.activeTab !== 'signer1'}>
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
						<div>
							<label for="signerName" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Nama Lengkap Penandatangan *</label>
							<input
								id="signerName"
								type="text"
								name="signerName"
								required
								bind:value={templateModalState.signerName}
								placeholder="Contoh: Dr. Ir. Hendra Wijaya, M.Kom."
								class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
							/>
						</div>
						<div>
							<label for="signerTitle" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Jabatan Resmi *</label>
							<input
								id="signerTitle"
								type="text"
								name="signerTitle"
								required
								bind:value={templateModalState.signerTitle}
								placeholder="Contoh: Direktur Utama / Ketua Lembaga"
								class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
							/>
						</div>
					</div>

					<div>
						<label for="signerIdNumber" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
							ID / NIP / NIDN Penandatangan (Opsional)
						</label>
						<input
							id="signerIdNumber"
							type="text"
							name="signerIdNumber"
							bind:value={templateModalState.signerIdNumber}
							placeholder="Contoh: NIP. 19800512 200501 1 002 atau NIDN. 0712058001"
							class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
						/>
					</div>

					<!-- Tanda Tangan Digital Pihak 1 -->
					<SignaturePad
						id="signatureUrl"
						name="signatureUrl"
						label="Tanda Tangan Digital (Pihak 1)"
						bind:value={templateModalState.signatureUrl}
					/>
				</div>

				<!-- TAB 3: PENANDATANGAN KE-2 (DUAL-SIGNATORY) -->
				<div class="space-y-3.5 animate-in fade-in duration-150" class:hidden={templateModalState.activeTab !== 'signer2'}>
					<!-- Toggle Switch -->
					<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
						<div>
							<p class="text-xs font-bold text-slate-900 dark:text-white">Aktifkan Penandatangan Ke-2 (Dual-Signatory)</p>
							<p class="text-[11px] text-slate-500 mt-0.5">Misalnya Ketua Pelaksana, Dekan, atau Instruktur Utama di samping pimpinan lembaga</p>
						</div>

						<label class="relative inline-flex items-center cursor-pointer">
							<input
								type="checkbox"
								name="enableSecondSigner"
								bind:checked={templateModalState.enableSecondSigner}
								class="sr-only peer"
							/>
							<div class="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-indigo-600"></div>
						</label>
					</div>

					{#if templateModalState.enableSecondSigner}
						<div class="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800">
							<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
								<div>
									<label for="secondSignerName" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Nama Penandatangan Ke-2 *</label>
									<input
										id="secondSignerName"
										type="text"
										name="secondSignerName"
										bind:value={templateModalState.secondSignerName}
										placeholder="Dr. Ir. Hendra Gunawan, M.T."
										class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
									/>
								</div>
								<div>
									<label for="secondSignerTitle" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Jabatan Penandatangan Ke-2 *</label>
									<input
										id="secondSignerTitle"
										type="text"
										name="secondSignerTitle"
										bind:value={templateModalState.secondSignerTitle}
										placeholder="Ketua Panitia Pelaksana / Asesor Kompetensi"
										class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
									/>
								</div>
							</div>

							<div>
								<label for="secondSignerIdNumber" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
									ID / NIP / NIDN Penandatangan Ke-2 (Opsional)
								</label>
								<input
									id="secondSignerIdNumber"
									type="text"
									name="secondSignerIdNumber"
									bind:value={templateModalState.secondSignerIdNumber}
									placeholder="Contoh: NIP. 19850210 201001 1 005"
									class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
								/>
							</div>

							<!-- Tanda Tangan Digital Pihak 2 -->
							<SignaturePad
								id="secondSignatureUrl"
								name="secondSignatureUrl"
								label="Tanda Tangan Digital (Pihak 2)"
								bind:value={templateModalState.secondSignatureUrl}
							/>
						</div>
					{:else}
						<div class="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
							<span>Penandatangan kedua sedang nonaktif. Sertifikat akan menggunakan format 1 penandatangan utama tunggal.</span>
						</div>
					{/if}
				</div>

				<!-- TAB 4: STEMPEL RESMI & REDAKSIONAL DEFAULT -->
				<div class="space-y-3.5 animate-in fade-in duration-150" class:hidden={templateModalState.activeTab !== 'stamp'}>
					<!-- Stempel Resmi Institusi -->
					<ImageUpload
						id="stampUrl"
						name="stampUrl"
						label="Cap / Stempel Resmi Lembaga"
						helperText="Format PNG transparan sangat dianjurkan. Akan ditumpuk secara realistis di atas segel/tanda tangan."
						bind:value={templateModalState.stampUrl}
						maxHeightClass="max-h-16"
					/>

					<div>
						<label for="defaultTemplateText" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
							Teks Redaksional / Kalimat Kompetensi Default
						</label>
						<textarea
							id="defaultTemplateText"
							name="defaultTemplateText"
							rows="3"
							bind:value={templateModalState.defaultTemplateText}
							placeholder="Contoh: Diberikan atas partisipasi dan keberhasilan menyelesaikan kurikulum pelatihan dengan predikat Sangat Memuaskan."
							class="w-full p-2.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
						></textarea>
						<p class="text-[10px] text-slate-400 mt-1">Kalimat ini akan otomatis digunakan jika sertifikat diterbitkan tanpa teks pencapaian kustom.</p>
					</div>
				</div>

				<!-- Action Buttons -->
				<div class="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
					<div class="flex items-center gap-1.5 text-[11px] text-slate-400">
						<span>Tab {templateModalState.activeTab === 'general' ? '1' : templateModalState.activeTab === 'signer1' ? '2' : templateModalState.activeTab === 'signer2' ? '3' : '4'} dari 4</span>
					</div>

					<div class="flex items-center gap-2">
						<button
							type="button"
							onclick={() => (templateModalState.isOpen = false)}
							class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
						>
							Batal
						</button>
						<button
							type="submit"
							disabled={isSubmittingTemplate}
							class="px-4 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
						>
							<Check class="w-3.5 h-3.5" />
							<span>{isSubmittingTemplate ? 'Menyimpan...' : (templateModalState.isEditing ? 'Perbarui Template' : 'Simpan Template')}</span>
						</button>
					</div>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- MODAL: Pratinjau & Cetak Sertifikat -->
{#if previewCertData}
	<div class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:static print:bg-transparent print:p-0 print:m-0 print:overflow-visible">
		<div class="relative w-full max-w-5xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-2xl z-10 animate-in fade-in duration-200 max-h-[95vh] overflow-y-auto print:static print:w-auto print:max-w-none print:max-h-none print:border-none print:p-0 print:m-0 print:shadow-none print:bg-transparent print:overflow-visible">
			<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4 no-print print:hidden">
				<h3 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
					<Award class="w-4 h-4 text-indigo-600" />
					<span>Pratinjau Sertifikat Resmi</span>
				</h3>
				<button type="button" onclick={() => (previewCertData = null)} class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer">
					<X class="w-4 h-4" />
				</button>
			</div>

			<CertificatePreview
				certificate={previewCertData.certificate}
				template={previewCertData.template}
				showActions={true}
			/>
		</div>
	</div>
{/if}

<!-- MODAL: Konfirmasi Cabut Sertifikat -->
{#if revokeTargetCert}
	<div class="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
		<div class="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl z-10 animate-in fade-in duration-200">
			<h3 class="text-sm font-bold text-rose-600 flex items-center gap-2">
				<Ban class="w-4 h-4" />
				<span>Cabut Keabsahan Sertifikat</span>
			</h3>
			<p class="text-xs text-slate-600 dark:text-slate-300 mt-2">
				Apakah Anda yakin ingin mencabut sertifikat <strong>{revokeTargetCert.certificateNumber}</strong> atas nama <strong>{revokeTargetCert.recipientName}</strong>?
			</p>
			<p class="text-[11px] text-slate-400 mt-1">
				Setelah dicabut, status di halaman verifikasi publik akan menjadi "Dicabut" dan tidak dapat dianggap sah lagi.
			</p>

			<form
				method="POST"
				action="?/revoke"
				use:enhance={() => {
					isSubmittingRevoke = true;
					return async ({ result, update }) => {
						isSubmittingRevoke = false;
						if (result.type === 'success') {
							toast.success((result.data as any)?.message || 'Sertifikat berhasil dicabut.');
							revokeTargetCert = null;
							await update();
						} else if (result.type === 'failure') {
							toast.error((result.data as any)?.error || 'Gagal mencabut sertifikat.');
						}
					};
				}}
				class="space-y-3 pt-3"
			>
				<input type="hidden" name="id" value={revokeTargetCert.id} />
				<div>
					<label for="revokeReason" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Alasan Pencabutan</label>
					<input
						id="revokeReason"
						type="text"
						name="reason"
						required
						placeholder="Misal: Pelanggaran etika kompetensi / Pembatalan kegiatan"
						class="w-full py-1.5 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
					/>
				</div>

				<div class="flex items-center justify-end gap-2 pt-2">
					<button
						type="button"
						onclick={() => (revokeTargetCert = null)}
						class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
					>
						Batal
					</button>
					<button
						type="submit"
						disabled={isSubmittingRevoke}
						class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white shadow-sm cursor-pointer disabled:opacity-50"
					>
						{isSubmittingRevoke ? 'Mencabut...' : 'Cabut Sertifikat'}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
