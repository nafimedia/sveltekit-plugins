<script lang="ts">
	import {
		ArrowLeft,
		Save,
		FileText,
		ShieldCheck,
		RotateCcwClock,
		Printer,
		ExternalLink,
		CircleCheck,
		Info,
		Layers,
		Check
	} from '@lucide/svelte';
	import { enhance } from '$app/forms';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import RichTextEditor from '$lib/components/editor/RichTextEditor.svelte';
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
	let approvedBy = $state('');
	let approverRole = $state('Wakil Rektor II');
	let approverNip = $state('');
	let effectiveDate = $state('');
	let reviewCycleMonths = $state(12);
	let tags = $state('');
	let changelog = $state('');
	let content = $state('');

	let isSubmitting = $state(false);

	$effect.pre(() => {
		if (data.document) {
			title = data.document.title || '';
			coverSubtitle = data.document.coverSubtitle || '';
			documentNumber = data.document.documentNumber || '';
			categoryId = data.document.categoryId || '';
			version = data.document.version || 'v1.0';
			status = data.document.status;
			accessLevel = data.document.accessLevel;
			authorDepartment = data.document.authorDepartment || 'UPTSI UNU Purwokerto';
			authorRole = data.document.authorRole || 'Kepala UPTSI';
			authorName = data.document.authorName || 'Dr. Ari Tri Wibowo, S.H., M.H., M.Kn.';
			authorNpp = data.document.authorNpp || '19890721 201707 1 035';
			approvedBy = data.document.approvedBy || '';
			approverRole = data.document.approverRole || 'Wakil Rektor II';
			approverNip = data.document.approverNip || '';
			effectiveDate = data.document.effectiveDate
				? new Date(data.document.effectiveDate).toISOString().split('T')[0]
				: '';
			reviewCycleMonths = data.document.reviewCycleMonths || 12;
			tags = Array.isArray(data.document.tags) ? data.document.tags.join(', ') : '';
			content = data.document.content || '';
		}

		if (data.justCreated) {
			toast.success('Dokumen baru berhasil dibuat. Silakan lengkapi atau tinjau isi naskah.');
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
	<title>Edit Dokumen: {title || data.document.title} - UPTSI UNU Purwokerto</title>
</svelte:head>

<div class="space-y-6 max-w-7xl mx-auto pb-16">
	<!-- Top Navigation & Action Bar -->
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
					<h1 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white line-clamp-1">
						{title || data.document.title}
					</h1>
					<span class="px-2 py-0.5 text-[10px] font-mono font-bold rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
						{version}
					</span>
					<span class="px-2 py-0.5 text-[10px] font-semibold rounded-full uppercase {status === 'effective' ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400' : status === 'under_review' ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400'}">
						{status}
					</span>
				</div>
				<p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
					{documentNumber || 'Belum bernomor registrasi'}
				</p>
			</div>
		</div>

		<div class="flex items-center gap-2 self-end sm:self-auto">
			<a
				href="/documents/{data.document.id}/print"
				target="_blank"
				class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-xs"
			>
				<Printer class="w-3.5 h-3.5 text-emerald-600" />
				<span>Cetak A4 / PDF</span>
				<ExternalLink class="w-3 h-3 text-slate-400" />
			</a>
			<button
				type="button"
				onclick={() => {
					const btn = document.getElementById('edit-submit-btn');
					if (btn) btn.click();
				}}
				disabled={isSubmitting}
				class="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
			>
				<Save class="w-3.5 h-3.5" />
				<span>{isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
			</button>
		</div>
	</div>

	<!-- EDIT FORM -->
	<form
		method="POST"
		use:enhance={() => {
			isSubmitting = true;
			return async ({ update, result }) => {
				await update();
				isSubmitting = false;
				if (result.type === 'success') {
					toast.success('Perubahan dokumen berhasil disimpan.');
				} else if (result.type === 'failure') {
					toast.error((result.data as any)?.error || 'Gagal menyimpan perubahan.');
				}
			};
		}}
		class="space-y-6"
	>
		<!-- Hidden submit button -->
		<button type="submit" id="edit-submit-btn" class="hidden" aria-label="Simpan Perubahan Dokumen"></button>

		<!-- SECTION 1: METADATA & CONTROL PANEL -->
		<div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
			<div class="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
				<div class="flex items-center gap-2">
					<FileText class="w-4 h-4 text-emerald-600" />
					<h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
						Metadata Dokumen & Pengesahan
					</h3>
				</div>
				<div class="flex items-center gap-2">
					<span class="text-[11px] text-slate-400">ID:</span>
					<span class="text-[11px] font-mono text-slate-500">{data.document.id.slice(0, 8)}...</span>
				</div>
			</div>

			<!-- Row 1: Title & Subtitle -->
			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div>
					<label for="edit-doc-title" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Judul Resmi Dokumen <span class="text-rose-500">*</span>
					</label>
					<input
						id="edit-doc-title"
						type="text"
						name="title"
						bind:value={title}
						required
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
				<div>
					<label for="edit-doc-subtitle" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Subjudul / Tema Dokumen
					</label>
					<input
						id="edit-doc-subtitle"
						type="text"
						name="coverSubtitle"
						bind:value={coverSubtitle}
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
			</div>

			<!-- Row 2: Doc Number, Category, Version, Status -->
			<div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
				<div>
					<label for="edit-doc-number" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Nomor Registrasi / SK
					</label>
					<input
						id="edit-doc-number"
						type="text"
						name="documentNumber"
						bind:value={documentNumber}
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
				<div>
					<label for="edit-doc-category" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Kategori Dokumen
					</label>
					<select
						id="edit-doc-category"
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
					<label for="edit-doc-version" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Versi Dokumen
					</label>
					<input
						id="edit-doc-version"
						type="text"
						name="version"
						bind:value={version}
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
				<div>
					<label for="edit-doc-status" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Status Siklus Hidup
					</label>
					<select
						id="edit-doc-status"
						name="status"
						bind:value={status}
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
					>
						<option value="draft">Draft (Draf Rancangan)</option>
						<option value="under_review">Under Review (Dalam Kajian Biro/WR)</option>
						<option value="effective">Effective (Diberlakukan Resmi)</option>
						<option value="archived">Archived (Diarsipkan / Digantikan)</option>
					</select>
				</div>
			</div>

			<!-- Row 3: Access Level, Effective Date, Review Cycle, Tags -->
			<div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
				<div>
					<label for="edit-doc-access" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Tingkat Akses
					</label>
					<select
						id="edit-doc-access"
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
					<label for="edit-doc-date" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Tanggal Berlaku Efektif
					</label>
					<input
						id="edit-doc-date"
						type="date"
						name="effectiveDate"
						bind:value={effectiveDate}
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
				<div>
					<label for="edit-doc-review" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Siklus Kaji Ulang (Bulan)
					</label>
					<input
						id="edit-doc-review"
						type="number"
						name="reviewCycleMonths"
						bind:value={reviewCycleMonths}
						min="1"
						max="60"
						class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
					/>
				</div>
				<div>
					<label for="edit-doc-tags" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
						Kata Kunci / Tag
					</label>
					<input
						id="edit-doc-tags"
						type="text"
						name="tags"
						bind:value={tags}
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
								<label for="edit-doc-author-dept" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.authorDept}
								</label>
								<input
									id="edit-doc-author-dept"
									type="text"
									name="authorDepartment"
									bind:value={authorDepartment}
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
							<div>
								<label for="edit-doc-author-role" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.authorRole}
								</label>
								<input
									id="edit-doc-author-role"
									type="text"
									name="authorRole"
									bind:value={authorRole}
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
							<div>
								<label for="edit-doc-author-name" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.authorName}
								</label>
								<input
									id="edit-doc-author-name"
									type="text"
									name="authorName"
									bind:value={authorName}
									placeholder="Dr. Ari Tri Wibowo, S.H., M.H., M.Kn."
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
							<div>
								<label for="edit-doc-author-npp" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.authorNpp}
								</label>
								<input
									id="edit-doc-author-npp"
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
								<label for="edit-doc-approver-role" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.approverRole}
								</label>
								<input
									id="edit-doc-approver-role"
									type="text"
									name="approverRole"
									bind:value={approverRole}
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
							<div>
								<label for="edit-doc-approver-name" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.approvedBy}
								</label>
								<input
									id="edit-doc-approver-name"
									type="text"
									name="approvedBy"
									bind:value={approvedBy}
									placeholder="Dr. Ir. Achmad Iqbal, M.Si"
									class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
								/>
							</div>
							<div class="sm:col-span-2">
								<label for="edit-doc-approver-nip" class="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
									{i18n.t.documents.approverNip}
								</label>
								<input
									id="edit-doc-approver-nip"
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

			<!-- Changelog Note -->
			<div class="pt-2 border-t border-slate-100 dark:border-slate-800">
				<label for="edit-doc-changelog" class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
					Catatan Riwayat Revisi (Changelog)
				</label>
				<input
					id="edit-doc-changelog"
					type="text"
					name="changelog"
					bind:value={changelog}
					placeholder="Contoh: Pembaruan klausul keamanan password dan rotasi 2FA berkala"
					class="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
				/>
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
					minHeight="580px"
				/>
			</div>
		</div>
	</form>
</div>
