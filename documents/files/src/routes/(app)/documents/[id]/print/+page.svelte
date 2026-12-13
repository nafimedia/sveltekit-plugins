<script lang="ts">
	import { Printer, ArrowLeft, PenLine, ExternalLink, ShieldCheck, FileText } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const doc = $derived(data.document);
	const tenant = $derived(data.tenant);

	function formatDate(date: string | Date | null | undefined) {
		if (!date) return '-';
		return new Date(date).toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
	}

	function handlePrint() {
		window.print();
	}
</script>

<svelte:head>
	<title>{doc.documentNumber || 'Dokumen'} - {doc.title}</title>
</svelte:head>

<!-- Top Bar (Hidden on print) -->
<div class="print:hidden mb-6 flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm max-w-5xl mx-auto">
	<div class="flex items-center gap-3">
		<a
			href="/documents"
			class="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
		>
			<ArrowLeft class="w-4 h-4" />
			<span>Kembali ke Repositori</span>
		</a>
		<span class="text-slate-300 dark:text-slate-700">|</span>
		<a
			href="/documents/{doc.id}/edit"
			class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
		>
			<PenLine class="w-3.5 h-3.5" />
			<span>Edit Isi Naskah</span>
		</a>
	</div>

	<!-- Controls & Print -->
	<div class="flex flex-wrap items-center gap-3">
		<span class="text-xs text-slate-500">
			Status: <strong class="uppercase font-mono {doc.status === 'effective' ? 'text-emerald-600' : 'text-amber-600'}">{doc.status}</strong>
			({doc.version})
		</span>

		<button
			type="button"
			onclick={handlePrint}
			class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
		>
			<Printer class="w-4 h-4" />
			<span>Cetak Dokumen Resmi (PDF)</span>
		</button>
	</div>
</div>

<!-- PRINTABLE A4 DOCUMENT WRAPPER -->
<div class="document-print-wrapper max-w-4xl mx-auto bg-white p-8 sm:p-14 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl print:shadow-none print:border-none print:p-0 print:m-0 font-serif text-slate-900">
	
	<!-- ================= KOP SURAT RESMI UNIVERSITAS ================= -->
	<div class="kop-surat-header pb-3 mb-4 text-center border-b-2 border-slate-900">
		<div class="flex items-center justify-center gap-5 mb-2">
			<!-- Logo UNU Purwokerto / Tenant -->
			{#if tenant.logoUrl}
				<img
					src={tenant.logoUrl}
					alt="Logo UNU Purwokerto"
					class="w-20 h-20 object-contain shrink-0"
				/>
			{:else}
				<div class="w-18 h-18 rounded-full border-2 border-emerald-800 flex items-center justify-center bg-emerald-50 text-emerald-900 font-bold text-lg font-sans shrink-0">
					UNU
				</div>
			{/if}

			<!-- Kop Text -->
			<div class="text-center font-sans">
				<h2 class="text-base sm:text-lg font-black tracking-tight uppercase text-emerald-900 leading-tight">
					UNIVERSITAS NAHDLATUL ULAMA PURWOKERTO
				</h2>
				<h3 class="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-900 mt-0.5">
					UNIT PELAKSANA TEKNIS SISTEM INFORMASI (UPTSI)
				</h3>
				<p class="text-[10px] sm:text-[11px] text-slate-600 mt-1 leading-normal font-sans">
					Jl. Sultan Agung No. 42, Karangklesem, Purwokerto Selatan, Kab. Banyumas, Jawa Tengah 53144<br>
					Laman: <span class="text-emerald-800 font-medium">unupurwokerto.ac.id</span> | Pos-el: <span class="text-emerald-800 font-medium">uptsi@unupurwokerto.ac.id</span> | Telp/Fax: (0281) 6841836
				</p>
			</div>
		</div>

		<!-- Double Horizontal Rule (Garis Ganda Dokumen Dinas) -->
		<div class="w-full border-t-2 border-slate-900 mt-2"></div>
		<div class="w-full border-t border-slate-900 mt-0.5"></div>
	</div>

	<!-- ================= KOTAK KENDALI MUTU & DOKUMEN REGULASI ================= -->
	<div class="mb-8 font-sans">
		<table class="w-full border-collapse border border-slate-400 text-[11px] leading-snug">
			<tbody>
				<tr class="bg-slate-50">
					<td class="border border-slate-400 p-2 font-bold uppercase w-1/4">Nomor Dokumen</td>
					<td class="border border-slate-400 p-2 font-mono font-bold w-1/4 text-emerald-900">
						{doc.documentNumber || '-'}
					</td>
					<td class="border border-slate-400 p-2 font-bold uppercase w-1/4">Status Siklus</td>
					<td class="border border-slate-400 p-2 font-bold uppercase w-1/4">
						<span class="px-2 py-0.5 rounded text-[10px] font-semibold {doc.status === 'effective' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
							{doc.status}
						</span>
					</td>
				</tr>
				<tr>
					<td class="border border-slate-400 p-2 font-bold uppercase">Klasifikasi Regulasi</td>
					<td class="border border-slate-400 p-2">{doc.categoryName || 'Tata Kelola TI'}</td>
					<td class="border border-slate-400 p-2 font-bold uppercase">Versi Dokumen</td>
					<td class="border border-slate-400 p-2 font-mono font-bold">{doc.version}</td>
				</tr>
				<tr class="bg-slate-50">
					<td class="border border-slate-400 p-2 font-bold uppercase">Tanggal Berlaku</td>
					<td class="border border-slate-400 p-2">{formatDate(doc.effectiveDate)}</td>
					<td class="border border-slate-400 p-2 font-bold uppercase">Siklus Kaji Ulang</td>
					<td class="border border-slate-400 p-2">{doc.reviewCycleMonths} Bulan Sekali</td>
				</tr>
				<tr>
					<td class="border border-slate-400 p-2 font-bold uppercase">Tingkat Akses</td>
					<td class="border border-slate-400 p-2 uppercase font-semibold text-slate-700">
						{doc.accessLevel === 'public' ? 'Publik Sivitas Akademika' : doc.accessLevel === 'internal' ? 'Internal Dosen & Staf' : 'Rahasia Terbatas'}
					</td>
					<td class="border border-slate-400 p-2 font-bold uppercase">Unit Pengusul</td>
					<td class="border border-slate-400 p-2 font-semibold">{doc.authorDepartment}</td>
				</tr>
			</tbody>
		</table>
	</div>

	<!-- ================= JUDUL NASKAH ================= -->
	<div class="text-center mb-8">
		<h1 class="text-base sm:text-xl font-bold uppercase tracking-tight text-slate-950 font-sans leading-snug">
			{doc.title}
		</h1>
		{#if doc.coverSubtitle}
			<p class="text-xs sm:text-sm font-sans italic text-slate-600 mt-1 max-w-2xl mx-auto">
				{doc.coverSubtitle}
			</p>
		{/if}
	</div>

	<!-- ================= ISI NASKAH (RENDERED HTML) ================= -->
	<div class="document-content-body font-sans text-xs sm:text-sm leading-relaxed text-slate-900 space-y-4">
		{#if doc.content}
			{@html doc.content}
		{:else}
			<p class="italic text-slate-400 text-center py-10">
				(Belum ada isi naskah dokumen yang tersimpan. Silakan buka fitur "Edit Isi Naskah" untuk melengkapi.)
			</p>
		{/if}
	</div>

	<!-- ================= BLOK PENGESAHAN DAN TANDA TANGAN RESMI ================= -->
	<div class="mt-14 pt-6 border-t border-slate-300 font-sans text-xs leading-normal page-break-inside-avoid">
		<div class="text-right text-[11px] text-slate-600 mb-4 font-sans">
			Purwokerto, {formatDate(doc.effectiveDate)}
		</div>

		<div class="grid grid-cols-2 gap-8 text-center">
			<!-- Pihak Penyusun -->
			<div class="flex flex-col justify-between h-44 border border-slate-200 p-3 rounded-lg bg-slate-50/50">
				<div>
					<p class="font-bold uppercase tracking-wider text-[11px] text-slate-700">Disiapkan Oleh:</p>
					<p class="font-semibold text-slate-900 mt-0.5">{doc.authorRole || 'Kepala UPTSI'}</p>
					<p class="text-[11px] text-slate-500">{doc.authorDepartment || 'UPTSI UNU Purwokerto'}</p>
				</div>
				<div>
					<div class="text-[10px] text-slate-400 italic mb-2"></div>
					<p class="font-bold underline text-slate-900">{doc.authorName || 'Dr. Ari Tri Wibowo, S.H., M.H., M.Kn.'}</p>
					<p class="text-[10px] text-slate-500 font-mono">
						{doc.authorNpp
							? (doc.authorNpp.startsWith('NPP') ? doc.authorNpp : `NPP. ${doc.authorNpp}`)
							: 'NPP. 19890721 201707 1 035'}
					</p>
				</div>
			</div>

			<!-- Pihak Pengesah (Rektor / Wakil Rektor) -->
			<div class="flex flex-col justify-between h-44 border border-slate-200 p-3 rounded-lg bg-slate-50/50">
				<div>
					<p class="font-bold uppercase tracking-wider text-[11px] text-slate-700">Disetujui & Ditetapkan Oleh:</p>
					<p class="font-semibold text-slate-900 mt-0.5">{doc.approverRole || 'Rektor UNU Purwokerto'}</p>
					<p class="text-[11px] text-slate-500">Universitas Nahdlatul Ulama Purwokerto</p>
				</div>
				<div>
					<div class="text-[10px] text-slate-400 italic mb-2"></div>
					<p class="font-bold underline text-slate-900">{doc.approvedBy || 'Dr.Ir. Achmad Iqbal, M.Si'}</p>
					<p class="text-[10px] text-slate-500 font-mono">
						{doc.approverNip
							? (doc.approverNip.startsWith('NPP') ? doc.approverNip : `NPP. ${doc.approverNip}`)
							: 'NPP. 19580331 202203 1 239'}
					</p>
				</div>
			</div>
		</div>

		<!-- Digital Verification Footer -->
		<div class="mt-8 pt-3 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 font-mono">
			<div class="flex items-center gap-1.5">
				<ShieldCheck class="w-3.5 h-3.5 text-emerald-600" />
				<span>Dokumen Resmi UPTSI UNU Purwokerto • Terdaftar pada Sistem Informasi Tata Kelola</span>
			</div>
			<div>
				No. Reg: {doc.documentNumber || doc.id.slice(0, 12)}
			</div>
		</div>
	</div>
</div>

<style>
	@media print {
		:global(body) {
			background: white !important;
			color: black !important;
			padding: 0 !important;
			margin: 0 !important;
		}

		:global(#app-sidebar),
		:global(#app-header),
		:global(nav),
		:global(.print\:hidden) {
			display: none !important;
		}

		@page {
			size: A4 portrait;
			margin: 15mm 15mm 15mm 15mm;
		}

		.document-print-wrapper {
			max-width: 100% !important;
			width: 100% !important;
			padding: 0 !important;
			border: none !important;
			box-shadow: none !important;
		}

		.page-break-inside-avoid {
			break-inside: avoid !important;
			page-break-inside: avoid !important;
		}

		h2, h3 {
			break-after: avoid !important;
			page-break-after: avoid !important;
		}

		table {
			break-inside: auto !important;
		}

		tr {
			break-inside: avoid !important;
			page-break-inside: avoid !important;
		}
	}

	/* Typographic refinement for rendered HTML content */
	.document-content-body :global(h2) {
		font-size: 1rem;
		font-weight: 700;
		text-transform: uppercase;
		margin-top: 1.5rem;
		margin-bottom: 0.5rem;
		padding-bottom: 0.25rem;
		border-bottom: 1px solid #cbd5e1;
		color: #0f172a;
	}

	.document-content-body :global(h3) {
		font-size: 0.875rem;
		font-weight: 700;
		margin-top: 1rem;
		margin-bottom: 0.4rem;
		color: #1e293b;
	}

	.document-content-body :global(p) {
		margin-bottom: 0.65rem;
		text-align: justify;
		line-height: 1.6;
	}

	.document-content-body :global(ol),
	.document-content-body :global(ul) {
		padding-left: 1.5rem;
		margin-bottom: 0.75rem;
		line-height: 1.6;
	}

	.document-content-body :global(li) {
		margin-bottom: 0.25rem;
		text-align: justify;
	}

	.document-content-body :global(table) {
		width: 100%;
		border-collapse: collapse;
		margin: 1rem 0;
		font-size: 0.75rem;
	}

	.document-content-body :global(th),
	.document-content-body :global(td) {
		border: 1px solid #94a3b8;
		padding: 0.4rem 0.6rem;
		vertical-align: top;
	}

	.document-content-body :global(th) {
		background-color: #f1f5f9;
		font-weight: 700;
	}

	.document-content-body :global(blockquote) {
		border-left: 3px solid #10b981;
		padding: 0.5rem 1rem;
		margin: 0.75rem 0;
		background-color: #f8fafc;
	}
</style>
