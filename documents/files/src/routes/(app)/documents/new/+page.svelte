<script lang="ts">
	import {
		ArrowLeft,
		BookOpen,
		Save,
		FileText,
		ShieldCheck,
		RotateCcwClock,
		Layers,
		Eye,
		CircleCheck,
		Info,
		Plus,
		Check
	} from '@lucide/svelte';
	import { enhance } from '$app/forms';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import RichTextEditor from '$lib/components/editor/RichTextEditor.svelte';
	import { GOVERNANCE_TEMPLATES, type GovernanceTemplate } from '$lib/data/governanceTemplates';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// State fields
	let title = $state('');
	let coverSubtitle = $state('');
	let documentNumber = $state('');
	let categoryId = $state('');
	let version = $state('v1.0');
	let status = $state<'draft' | 'under_review' | 'effective' | 'archived'>('draft');
	let accessLevel = $state<'public' | 'internal' | 'restricted'>('internal');
	let authorDepartment = $state('UPTSI UNU Purwokerto');
	let authorRole = $state('Kepala UPTSI');
	let authorName = $state('Dr. Ari Tri Wibowo, S.H., M.H., M.Kn.');
	let authorNpp = $state('19890721 201707 1 035');
	let approvedBy = $state('Dr.Ir. Achmad Iqbal, M.Si');
	let approverRole = $state('Rektor Universitas Nahdlatul Ulama Purwokerto');
	let approverNip = $state('19580331 202203 1 239');
	let effectiveDate = $state(new Date().toISOString().split('T')[0]);
	let reviewCycleMonths = $state(12);
	let tags = $state('');
	let content = $state('');

	let selectedTemplateKey = $state<string | null>(null);
	let isSubmitting = $state(false);

	// Find default category ID mapping
	function findCategoryIdBySlug(slug: string): string {
		const found = data.categories?.find((c) => c.slug === slug);
		return found ? found.id : (data.categories?.[0]?.id || '');
	}

	function applyTemplate(tpl: GovernanceTemplate) {
		selectedTemplateKey = tpl.key;
		title = tpl.title;
		coverSubtitle = tpl.coverSubtitle;
		documentNumber = tpl.documentNumber;
		categoryId = findCategoryIdBySlug(tpl.categorySlug);
		version = tpl.version;
		status = tpl.status;
		accessLevel = tpl.accessLevel;
		authorDepartment = tpl.authorDepartment;
		authorRole = tpl.authorRole;
		if (tpl.authorName) authorName = tpl.authorName;
		if (tpl.authorNpp) authorNpp = tpl.authorNpp;
		approvedBy = tpl.approvedBy;
		approverRole = tpl.approverRole;
		if (tpl.approverNip) approverNip = tpl.approverNip;
		if (tpl.effectiveDate) effectiveDate = tpl.effectiveDate;
		reviewCycleMonths = tpl.reviewCycleMonths;
		tags = tpl.tags.join(', ');
		content = tpl.content.trim();
		toast.success(`Template "${tpl.title}" berhasil dimuat ke editor.`);
	}

	// Auto apply if template query param exists and sync defaults
	$effect.pre(() => {
		if (data.defaultAuthorDepartment) authorDepartment = data.defaultAuthorDepartment;
		if (data.defaultAuthorRole) authorRole = data.defaultAuthorRole;
		if (data.defaultAuthorName) authorName = data.defaultAuthorName;
		if (data.defaultAuthorNpp) authorNpp = data.defaultAuthorNpp;
		if (data.defaultApprovedBy) approvedBy = data.defaultApprovedBy;
		if (data.defaultApproverRole) approverRole = data.defaultApproverRole;
		if (data.defaultApproverNip) approverNip = data.defaultApproverNip;
		if (data.templateKey && !selectedTemplateKey) {
			selectedTemplateKey = data.templateKey;
			const matched = GOVERNANCE_TEMPLATES.find((t) => t.key === data.templateKey);
			if (matched && !title) {
				applyTemplate(matched);
			}
		}
	});

	// Quick Inserter functions
	function insertClause(clauseType: 'legal_basis' | 'rpo_rto' | 'nda_block' | 'sign_block') {
		let htmlSnippet = '';
		switch (clauseType) {
			case 'legal_basis':
				htmlSnippet = `<h3>LANDASAN HUKUM DAN REGULASI ACUAN</h3>
<ol>
	<li>Undang-Undang Republik Indonesia Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional.</li>
	<li>Undang-Undang Republik Indonesia Nomor 11 Tahun 2008 tentang Informasi dan Transaksi Elektronik sebagaimana telah diubah dengan UU Nomor 1 Tahun 2024.</li>
	<li>Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Perlindungan Data Pribadi (UU PDP).</li>
	<li>Statuta Universitas Nahdlatul Ulama Purwokerto.</li>
	<li>Peraturan Rektor UNU Purwokerto tentang Tata Kelola Sistem dan Teknologi Informasi.</li>
</ol>`;
				break;
			case 'rpo_rto':
				htmlSnippet = `<h3>MATRIKS PARAMETER RECOVERY POINT & RECOVERY TIME OBJECTIVE</h3>
<table border="1" cellpadding="8" style="width:100%; border-collapse: collapse; margin: 10px 0;">
	<thead>
		<tr style="background-color: #f1f5f9;">
			<th>Nama Sistem / Layanan</th>
			<th>Target RPO</th>
			<th>Target RTO</th>
			<th>Prioritas Pemulihan</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td>SIAKAD & Portal Mahasiswa</td>
			<td>&le; 1 Jam</td>
			<td>&le; 4 Jam</td>
			<td>Tinggi (Kritis)</td>
		</tr>
		<tr>
			<td>Feeder PDDIKTI & Sinkronisasi</td>
			<td>&le; 6 Jam</td>
			<td>&le; 8 Jam</td>
			<td>Tinggi</td>
		</tr>
		<tr>
			<td>LMS & E-Learning</td>
			<td>&le; 12 Jam</td>
			<td>&le; 12 Jam</td>
			<td>Sedang</td>
		</tr>
	</tbody>
</table>`;
				break;
			case 'nda_block':
				htmlSnippet = `<h3>KLAUSUL KERAHASIAAN INFORMASI (NON-DISCLOSURE CLAUSE)</h3>
<p>Pihak pengelola, teknisi, maupun pengembang dilarang keras membuka, mempublikasikan, atau membocorkan data pribadi mahasiswa, nilai akademik, informasi keuangan, serta kredensial server kepada pihak ketiga manapun tanpa persetujuan tertulis dari Rektorat UNU Purwokerto. Pelanggaran terhadap klausul ini tunduk pada sanksi administratif dan pidana sesuai ketentuan perundang-undangan.</p>`;
				break;
			case 'sign_block': {
				const nppDisplay = authorNpp ? (authorNpp.startsWith('NPP') ? authorNpp : `NPP. ${authorNpp}`) : 'NPP. 19890721 201707 1 035';
				const nipDisplay = approverNip 
					? (approverNip.startsWith('NPP') ? approverNip : `NPP. ${approverNip}`)
					: 'NPP. ..............................';
				htmlSnippet = `<div style="margin-top: 40px; display: flex; justify-content: space-between; page-break-inside: avoid;">
	<div style="text-align: center; width: 45%;">
		<p>Disiapkan Oleh,<br><strong>${authorRole || 'Kepala UPTSI UNU Purwokerto'}</strong></p>
		<div style="height: 70px;"></div>
		<p><u>${authorName || 'Dr. Ari Tri Wibowo, S.H., M.H., M.Kn.'}</u><br>${nppDisplay}</p>
	</div>
	<div style="text-align: center; width: 45%;">
		<p>Menyetujui & Menetapkan,<br><strong>${approverRole || 'Rektor UNU Purwokerto'}</strong></p>
		<div style="height: 70px;"></div>
		<p><u>${approvedBy || 'Dr.Ir. Achmad Iqbal, M.Si'}</u><br>${nipDisplay}</p>
	</div>
</div>`;
				break;
			}
		}

		content = content ? `${content}\n\n${htmlSnippet}` : htmlSnippet;
		toast.success('Klausul berhasil disisipkan ke akhir naskah.');
	}
</script>

<svelte:head>
	<title>Buat Dokumen Tata Kelola Baru - UPTSI UNU Purwokerto</title>
</svelte:head>

<div class="space-y-6 max-w-7xl mx-auto pb-16">
	<!-- Top Navigation Bar -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
		<div class="flex items-center gap-3">
			<a
				href="/documents"
				class="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
				title="Kembali ke Repositori Dokumen"
			>
				<ArrowLeft class="w-5 h-5" />
			</a>
			<div>
				<div class="flex items-center gap-2">
					<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
						Buat Dokumen Tata Kelola & Kebijakan TI
					</h1>
					<span class="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400">
						Document Editor
					</span>
				</div>
			</div>
		</div>

		<div class="flex items-center gap-2 self-end sm:self-auto">
			<a
				href="/documents"
				class="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
			>
				Batal
			</a>
			<button
				type="button"
				onclick={() => {
					status = 'draft';
					const btn = document.getElementById('submit-btn');
					if (btn) btn.click();
				}}
				class="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
			>
				Simpan Draf
			</button>
			<button
				type="button"
				onclick={() => {
					status = 'effective';
					const btn = document.getElementById('submit-btn');
					if (btn) btn.click();
				}}
				disabled={isSubmitting}
				class="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
			>
				<Save class="w-3.5 h-3.5" />
				<span>{isSubmitting ? 'Menyimpan...' : 'Terbitkan Dokumen'}</span>
			</button>
		</div>
	</div>

	<!-- PRESET TEMPLATE BANNER (FASE 2 SELECTOR) -->
	<div class="p-5 rounded-2xl bg-linear-to-r from-emerald-50/80 via-teal-50/50 to-white dark:from-slate-900 dark:via-emerald-950/20 dark:to-slate-900 border border-emerald-200 dark:border-emerald-800/50 shadow-xs">
		<div class="flex items-start justify-between gap-4 mb-3.5">
			<div class="flex items-center gap-2.5">
				<div class="p-2 rounded-xl bg-emerald-600 text-white shadow-xs">
					<BookOpen class="w-4 h-4" />
				</div>
				<div>
					<h3 class="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
						Template Resmi Tata Kelola & Keamanan TI (Fase 2 UNU Purwokerto)
					</h3>
					<p class="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
						Pilih salah satu template di bawah ini untuk mengisi seluruh pasal, matriks, dan klausul hukum resmi secara otomatis ke dalam editor:
					</p>
				</div>
			</div>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
			{#each GOVERNANCE_TEMPLATES as tpl}
				<button
					type="button"
					onclick={() => applyTemplate(tpl)}
					class="text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between {selectedTemplateKey === tpl.key ? 'bg-white dark:bg-slate-800 border-emerald-500 shadow-sm ring-2 ring-emerald-500/20' : 'bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700'}"
				>
					<div>
						<div class="flex items-center justify-between mb-1.5">
							<span class="text-[10px] font-bold px-2 py-0.5 rounded-full {tpl.key === 'renstra_sti' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' : tpl.key === 'kebijakan_keamanan_nda' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'}">
								{tpl.categorySlug === 'renstra-ti' ? 'Renstra' : tpl.categorySlug === 'kebijakan-infosec' ? 'Keamanan' : 'SOP'}
							</span>
							{#if selectedTemplateKey === tpl.key}
								<span class="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
									<Check class="w-3 h-3" /> Dipilih
								</span>
							{/if}
						</div>
						<h4 class="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
							{tpl.title}
						</h4>
						<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
							{tpl.coverSubtitle}
						</p>
					</div>

					<div class="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-[10px] text-slate-400">
						<span>{tpl.documentNumber.split('/')[0]}</span>
						<span class="font-semibold text-emerald-600 dark:text-emerald-400">Gunakan Template &rarr;</span>
					</div>
				</button>
			{/each}
		</div>
	</div>

	<!-- MAIN FORM CONTAINER -->
	<form
		method="POST"
		use:enhance={() => {
			isSubmitting = true;
			return async ({ update, result }) => {
				await update();
				isSubmitting = false;
				if (result.type === 'failure') {
					toast.error((result.data as any)?.error || 'Gagal menyimpan dokumen.');
				}
			};
		}}
		class="space-y-6"
	>
		<!-- Hidden submit button for programatic trigger -->
		<button type="submit" id="submit-btn" class="hidden" aria-label="Simpan Dokumen"></button>
		<input type="hidden" name="status" value={status} />

		<!-- SECTION 1: METADATA & CONTROL PANEL -->
		<div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
			<div class="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
				<FileText class="w-4 h-4 text-emerald-600" />
				<h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
					Identitas Dokumen & Pengesahan
				</h3>
			</div>

			<!-- Row 1: Title & Subtitle -->
			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="doc-title" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Judul Resmi Dokumen <span class="text-rose-500">*</span>
					</label>
					<input
						id="doc-title"
						type="text"
						name="title"
						bind:value={title}
						required
						placeholder="Contoh: Rencana Strategis Sistem dan Teknologi Informasi 2024–2029"
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
				<div>
					<label for="doc-subtitle" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Subjudul / Tema Dokumen
					</label>
					<input
						id="doc-subtitle"
						type="text"
						name="coverSubtitle"
						bind:value={coverSubtitle}
						placeholder="Contoh: Cetak Biru Transformasi Digital Smart Nahdliyyin Campus"
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
			</div>

			<!-- Row 2: Doc Number, Category, Version -->
			<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
				<div>
					<label for="doc-number" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Nomor Registrasi / SK Dokumen
					</label>
					<input
						id="doc-number"
						type="text"
						name="documentNumber"
						bind:value={documentNumber}
						placeholder="Contoh: 01/UNU-PWT.14/SOP/2026"
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
				<div>
					<label for="doc-category" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Kategori Regulasi
					</label>
					<select
						id="doc-category"
						name="categoryId"
						bind:value={categoryId}
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
					>
						{#each data.categories as cat}
							<option value={cat.id}>{cat.name}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="doc-version" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Versi Dokumen
					</label>
					<input
						id="doc-version"
						type="text"
						name="version"
						bind:value={version}
						placeholder="v1.0"
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
			</div>

			<!-- Row 3: Access Level, Effective Date, Review Cycle, Tags -->
			<div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
				<div>
					<label for="doc-access" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Tingkat Aksesibilitas
					</label>
					<select
						id="doc-access"
						name="accessLevel"
						bind:value={accessLevel}
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
					>
						<option value="public">Publik (Civitas & Mahasiswa)</option>
						<option value="internal">Internal (Dosen & Staf Kampus)</option>
						<option value="restricted">Rahasia (Khusus Tim Teknis TI / Pimpinan)</option>
					</select>
				</div>
				<div>
					<label for="doc-date" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Tanggal Berlaku Efektif
					</label>
					<input
						id="doc-date"
						type="date"
						name="effectiveDate"
						bind:value={effectiveDate}
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
				<div>
					<label for="doc-review" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Siklus Kaji Ulang (Bulan)
					</label>
					<input
						id="doc-review"
						type="number"
						name="reviewCycleMonths"
						bind:value={reviewCycleMonths}
						min="1"
						max="60"
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
				<div>
					<label for="doc-tags" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Kata Kunci / Tag (Pisahkan Koma)
					</label>
					<input
						id="doc-tags"
						type="text"
						name="tags"
						bind:value={tags}
						placeholder="Renstra, Tata Kelola, Keamanan"
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
			</div>

			<!-- Row 4: Signatories (Author & Approver) with NPP & NIP Form Inputs -->
			<div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
				<div class="flex items-center justify-between">
					<h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
						{i18n.t.documents.signatoriesTitle}
					</h3>
					<span class="text-[11px] text-slate-400">
						Format resmi pengesahan cetak & ekspor naskah
					</span>
				</div>

				<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
					<!-- Pihak Penyusun (Author) -->
					<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3">
						<div class="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-700/60 pb-2">
							<span class="text-xs font-semibold text-slate-800 dark:text-slate-200">
								{i18n.t.documents.preparedBy}
							</span>
							<span class="text-[10px] px-2 py-0.5 rounded-md font-mono bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
								Penyusun
							</span>
						</div>
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
							<div>
								<label for="doc-author-dept" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.authorDept}
								</label>
								<input
									id="doc-author-dept"
									type="text"
									name="authorDepartment"
									bind:value={authorDepartment}
									placeholder="UPTSI UNU Purwokerto"
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
							<div>
								<label for="doc-author-role" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.authorRole}
								</label>
								<input
									id="doc-author-role"
									type="text"
									name="authorRole"
									bind:value={authorRole}
									placeholder="Kepala UPTSI"
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
							<div>
								<label for="doc-author-name" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.authorName}
								</label>
								<input
									id="doc-author-name"
									type="text"
									name="authorName"
									bind:value={authorName}
									placeholder="Dr. Ari Tri Wibowo, S.H., M.H., M.Kn."
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
							<div>
								<label for="doc-author-npp" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.authorNpp}
								</label>
								<input
									id="doc-author-npp"
									type="text"
									name="authorNpp"
									bind:value={authorNpp}
									placeholder="19890721 201707 1 035"
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
						</div>
					</div>

					<!-- Pihak Pengesah (Approver) -->
					<div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3">
						<div class="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-700/60 pb-2">
							<span class="text-xs font-semibold text-slate-800 dark:text-slate-200">
								{i18n.t.documents.enactedBy}
							</span>
							<span class="text-[10px] px-2 py-0.5 rounded-md font-mono bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
								Pengesah
							</span>
						</div>
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
							<div>
								<label for="doc-approver-role" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.approverRole}
								</label>
								<input
									id="doc-approver-role"
									type="text"
									name="approverRole"
									bind:value={approverRole}
									placeholder="Rektor / Wakil Rektor II"
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
							<div>
								<label for="doc-approver-name" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.approvedBy}
								</label>
								<input
									id="doc-approver-name"
									type="text"
									name="approvedBy"
									bind:value={approvedBy}
									placeholder="Dr.Ir. Achmad Iqbal, M.Si"
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
							<div class="sm:col-span-2">
								<label for="doc-approver-nip" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.approverNip}
								</label>
								<input
									id="doc-approver-nip"
									type="text"
									name="approverNip"
									bind:value={approverNip}
									placeholder="19580331 202203 1 239"
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>

		<!-- SECTION 2: RICH TEXT EDITOR & CLAUSE INSERTERS -->
		<div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
				<div>
					<h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
						Naskah Dokumen & Klausul Hukum (Rich Text Editor)
					</h3>
					<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
						Gunakan toolbar format untuk mengatur judul bab, poin pasal, tabel, dan klausul tata kelola mutu
					</p>
				</div>

				<!-- Quick Inserters -->
				<div class="flex flex-wrap items-center gap-1.5">
					<span class="text-[10px] font-semibold uppercase text-slate-400 mr-1">Sisipkan:</span>
					<button
						type="button"
						onclick={() => insertClause('legal_basis')}
						class="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
					>
						+ Landasan Hukum
					</button>
					<button
						type="button"
						onclick={() => insertClause('rpo_rto')}
						class="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
					>
						+ Matriks RPO/RTO
					</button>
					<button
						type="button"
						onclick={() => insertClause('nda_block')}
						class="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
					>
						+ Klausul NDA
					</button>
					<button
						type="button"
						onclick={() => insertClause('sign_block')}
						class="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
					>
						+ Kolom Tanda Tangan
					</button>
				</div>
			</div>

			<!-- RichTextEditor Component -->
			<div class="relative">
				<RichTextEditor
					bind:value={content}
					name="content"
					placeholder="Ketik isi naskah kebijakan atau SOP lengkap di sini..."
					minHeight="540px"
				/>
			</div>
		</div>
	</form>
</div>
