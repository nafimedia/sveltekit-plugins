<script lang="ts">
	import type { PageData } from './$types';
	import CertificatePreview from '$lib/components/certificates/CertificatePreview.svelte';
	import {
		Award,
		TriangleAlert,
		CircleCheck,
		Ban,
		Calendar,
		Building2,
		User,
		FileText
	} from '@lucide/svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	function formatDate(d: string | Date | null | undefined): string {
		if (!d) return '-';
		return new Date(d).toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>
		{data.found && data.certificate
			? `Verifikasi Sertifikat: ${data.certificate.recipientName} - ${data.certificate.certificateNumber}`
			: 'Verifikasi Sertifikat Digital Tidak Ditemukan'}
	</title>
</svelte:head>

<div class="min-h-screen bg-slate-50 dark:bg-slate-950 py-8 px-4 sm:px-6 flex flex-col items-center">
	<div class="w-full max-w-4xl space-y-6">
		<!-- Header / Seal of Authenticity -->
		<div class="text-center space-y-2">
			<div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
				<Award class="w-4 h-4" />
				<span>Portal Verifikasi Sertifikat & Dokumen Digital Resmi</span>
			</div>
			<h1 class="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
				Pusat Validasi Keaslian Dokumen
			</h1>
		</div>

		{#if !data.found || !data.certificate || !data.template}
			<!-- Not Found Card -->
			<div class="p-8 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 shadow-xl text-center space-y-4">
				<div class="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
					<TriangleAlert class="w-8 h-8" />
				</div>
				<div class="space-y-1">
					<h2 class="text-lg font-bold text-slate-900 dark:text-white">Sertifikat Tidak Ditemukan</h2>
					<p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
						Kode verifikasi <code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-rose-600 dark:text-rose-400">{data.code}</code> tidak terdaftar di basis data resmi kami. Mohon pastikan kode atau tautan QR yang Anda pindai sudah benar.
					</p>
				</div>
			</div>
		{:else}
			{@const cert = data.certificate}
			{@const tpl = data.template}

			<!-- Status Banner -->
			{#if cert.status === 'valid'}
				<div class="p-6 rounded-2xl border border-emerald-200 dark:border-emerald-900/80 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-md flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
					<div class="w-14 h-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/20">
						<CircleCheck class="w-8 h-8" />
					</div>
					<div class="space-y-1">
						<div class="flex items-center justify-center sm:justify-start gap-2">
							<span class="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
								DOKUMEN ASLI & TERVERIFIKASI
							</span>
							<span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
						</div>
						<h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
							Sertifikat ini sah dan diterbitkan secara resmi oleh {tpl.issuerName}.
						</h2>
						<p class="text-xs text-slate-600 dark:text-slate-400">
							Nomor Registrasi: <span class="font-mono font-bold text-slate-900 dark:text-white">{cert.certificateNumber}</span> &bull; Terbit: {formatDate(cert.issueDate)}
						</p>
					</div>
				</div>
			{:else if cert.status === 'revoked'}
				<div class="p-6 rounded-2xl border border-rose-200 dark:border-rose-900/80 bg-rose-50/60 dark:bg-rose-950/30 shadow-md flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
					<div class="w-14 h-14 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-rose-500/20">
						<Ban class="w-8 h-8" />
					</div>
					<div class="space-y-1">
						<span class="text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-300">
							PERINGATAN: DOKUMEN TELAH DICABUT
						</span>
						<h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
							Keabsahan sertifikat ini telah dibatalkan oleh institusi penerbit.
						</h2>
						<p class="text-xs text-rose-600 dark:text-rose-400">
							Alasan Pencabutan: <em>"{cert.revokedReason || 'Tidak dijelaskan'}"</em>
						</p>
					</div>
				</div>
			{/if}

			<!-- Credential Details Grid -->
			<div class="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
				<h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-2">
					Informasi Kredensial Penerima
				</h3>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
					<div class="flex items-start gap-2.5">
						<User class="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
						<div>
							<p class="text-slate-500 dark:text-slate-400">Nama Penerima</p>
							<p class="font-bold text-slate-900 dark:text-white text-sm">{cert.recipientName}</p>
							{#if cert.recipientIdentifier}
								<p class="font-mono text-[11px] text-slate-500">ID / NIM: {cert.recipientIdentifier}</p>
							{/if}
						</div>
					</div>

					<div class="flex items-start gap-2.5">
						<FileText class="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
						<div>
							<p class="text-slate-500 dark:text-slate-400">Program / Kegiatan</p>
							<p class="font-bold text-slate-900 dark:text-white text-sm">{cert.courseOrEventName}</p>
						</div>
					</div>

					<div class="flex items-start gap-2.5">
						<Building2 class="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
						<div>
							<p class="text-slate-500 dark:text-slate-400">Institusi Penerbit</p>
							<p class="font-bold text-slate-900 dark:text-white">{tpl.issuerName}</p>
							<p class="text-slate-500">{tpl.signerName} ({tpl.signerTitle})</p>
						</div>
					</div>

					<div class="flex items-start gap-2.5">
						<Calendar class="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
						<div>
							<p class="text-slate-500 dark:text-slate-400">Tanggal Terbit Dokumen</p>
							<p class="font-bold text-slate-900 dark:text-white">{formatDate(cert.issueDate)}</p>
						</div>
					</div>
				</div>
			</div>

			<!-- Visual Certificate Render -->
			<div class="space-y-3 pt-2">
				<h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center">
					Salinan Dokumen Sertifikat Digital
				</h3>
				<CertificatePreview
					certificate={cert}
					template={tpl}
					showActions={true}
				/>
			</div>
		{/if}
	</div>
</div>
