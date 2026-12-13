<script lang="ts">
	import type { CertificateTemplate, IssuedCertificate } from '$lib/server/db/schema';
	import { generateQrCodeSvg } from './qrCode';
	import {
		Award,
		ShieldCheck,
		Printer,
		ExternalLink,
		QrCode,
		RectangleHorizontal,
		RectangleVertical,
		Info
	} from '@lucide/svelte';

	interface Props {
		certificate: IssuedCertificate;
		template: CertificateTemplate;
		publicVerificationBaseUrl?: string;
		showActions?: boolean;
	}

	let {
		certificate,
		template,
		publicVerificationBaseUrl = '',
		showActions = true
	}: Props = $props();

	// Support both Landscape and Portrait layout modes with instant switching
	let currentLayout = $state<'landscape' | 'portrait'>('landscape');

	$effect.pre(() => {
		currentLayout = template.layout === 'portrait' ? 'portrait' : 'landscape';
	});

	let qrSvg = $state('');

	const isEmerald = $derived((template.theme || 'classic_navy') === 'modern_emerald');

	const verificationUrl = $derived.by(() => {
		const base = publicVerificationBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
		return `${base}/verify/${certificate.verificationCode}`;
	});

	$effect(() => {
		if (verificationUrl) {
			generateQrCodeSvg(verificationUrl).then((svg) => {
				qrSvg = svg;
			});
		}
	});

	function handlePrint() {
		const printArea = document.getElementById('certificate-print-area');
		if (!printArea) {
			window.print();
			return;
		}

		const prevTitle = document.title;
		const cleanName = certificate.recipientName.replace(/[^a-zA-Z0-9_-]/g, '_');
		document.title = `Sertifikat_${cleanName}_${certificate.certificateNumber}`;

		// Create a clean, isolated printing iframe to eliminate all modal/page overflow artifacts
		const iframe = document.createElement('iframe');
		iframe.style.position = 'fixed';
		iframe.style.top = '-9999px';
		iframe.style.left = '-9999px';
		iframe.style.width = '0px';
		iframe.style.height = '0px';
		iframe.style.border = 'none';
		document.body.appendChild(iframe);

		const frameDoc = iframe.contentWindow?.document;
		if (!frameDoc) {
			window.print();
			document.title = prevTitle;
			return;
		}

		// Harvest styles from current document
		const stylesheets = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
			.map((node) => node.outerHTML)
			.join('\n');

		const isLandscape = currentLayout === 'landscape';
		const isEmeraldTheme = (template.theme || 'classic_navy') === 'modern_emerald';
		const printBg = isEmeraldTheme ? '#ffffff' : '#fdfbf7';
		const printBorder = isEmeraldTheme ? 'none' : '8px double #1e293b';
		const printPadding = isEmeraldTheme ? '0mm !important' : (isLandscape ? '8mm 12mm' : '10mm 8mm');

		frameDoc.open();
		frameDoc.write(`<!DOCTYPE html>
<html>
<head>
	<meta charset="utf-8" />
	<title>Sertifikat_${cleanName}_${certificate.certificateNumber}</title>
	<link rel="preconnect" href="https://fonts.googleapis.com">
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
	<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600&family=UnifrakturMaguntia&display=swap" rel="stylesheet">
	${stylesheets}
	<style>
		@page {
			size: A4 ${currentLayout};
			margin: 0mm !important;
		}
		@page :left {
			margin: 0mm !important;
		}
		@page :right {
			margin: 0mm !important;
		}
		*, *::before, *::after {
			box-sizing: border-box !important;
		}
		html, body {
			margin: 0 !important;
			padding: 0 !important;
			width: 100% !important;
			height: 100% !important;
			overflow: hidden !important;
			background: ${printBg} !important;
			-webkit-print-color-adjust: exact !important;
			print-color-adjust: exact !important;
		}
		#certificate-print-area {
			position: absolute !important;
			inset: 0 !important;
			width: 100% !important;
			height: 100% !important;
			max-width: 100% !important;
			max-height: 100% !important;
			min-width: 100% !important;
			min-height: 100% !important;
			aspect-ratio: auto !important;
			margin: 0 !important;
			border: ${printBorder} !important;
			border-radius: 0 !important;
			box-shadow: none !important;
			box-sizing: border-box !important;
			background-color: ${printBg} !important;
			-webkit-print-color-adjust: exact !important;
			print-color-adjust: exact !important;
			overflow: hidden !important;
			page-break-inside: avoid !important;
			page-break-after: avoid !important;
			break-inside: avoid !important;
			break-after: avoid !important;
			padding: ${printPadding} !important;
		}
	</style>
</head>
<body>
	${printArea.outerHTML}
</body>
</html>`);
		frameDoc.close();

		setTimeout(() => {
			iframe.contentWindow?.focus();
			iframe.contentWindow?.print();
			document.title = prevTitle;
			setTimeout(() => {
				iframe.remove();
			}, 3000);
		}, 300);
	}

	function formatDate(d: string | Date | null | undefined): string {
		if (!d) return '-';
		const dateObj = new Date(d);
		return dateObj.toLocaleDateString('id-ID', {
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
	}
</script>

<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600&family=UnifrakturMaguntia&display=swap"
		rel="stylesheet"
	/>
	<style>
		@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600&family=UnifrakturMaguntia&display=swap');
		@media print {
			@page {
				size: A4 landscape;
				margin: 0mm !important;
			}
			@page :left {
				margin: 0mm !important;
			}
			@page :right {
				margin: 0mm !important;
			}
		}
	</style>
</svelte:head>

<div class="certificate-wrapper flex flex-col items-center gap-3 w-full">
	{#if showActions}
		<!-- Action Toolbar (hidden on print) -->
		<div class="no-print flex items-center justify-between w-full max-w-4xl px-1 flex-wrap gap-2">
			<!-- Status & Document Number -->
			<div class="flex items-center gap-2">
				<span
					class="px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 {certificate.status === 'valid'
						? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
						: certificate.status === 'revoked'
							? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
							: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800'}"
				>
					<ShieldCheck class="w-3.5 h-3.5" />
					<span class="capitalize">Status: {certificate.status === 'valid' ? 'Dokumen Sah / Valid' : certificate.status === 'revoked' ? 'Dicabut' : 'Kedaluwarsa'}</span>
				</span>
				<span class="text-xs font-mono text-slate-500 dark:text-slate-400">
					No: {certificate.certificateNumber}
				</span>
			</div>

			<!-- Controls: Orientation Selector + Verification Link + Print Button -->
			<div class="flex items-center gap-2">
				<!-- Segmented Orientation Switcher -->
				<div class="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
					<button
						type="button"
						onclick={() => (currentLayout = 'landscape')}
						class="px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer {currentLayout === 'landscape'
							? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
							: 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
						title="Mode Landscape (Mendatar)"
					>
						<RectangleHorizontal class="w-3.5 h-3.5" />
						<span>Landscape</span>
					</button>
					<button
						type="button"
						onclick={() => (currentLayout = 'portrait')}
						class="px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer {currentLayout === 'portrait'
							? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
							: 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}"
						title="Mode Portrait (Tegak)"
					>
						<RectangleVertical class="w-3.5 h-3.5" />
						<span>Portrait</span>
					</button>
				</div>

				<a
					href={verificationUrl}
					target="_blank"
					rel="noreferrer"
					class="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5"
				>
					<ExternalLink class="w-3.5 h-3.5" />
					<span class="hidden sm:inline">Verifikasi Publik</span>
				</a>
				<button
					type="button"
					onclick={handlePrint}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
				>
					<Printer class="w-3.5 h-3.5" />
					<span>Cetak / PDF</span>
				</button>
			</div>
		</div>

		<!-- Print Guide Notification -->
		<div class="no-print w-full max-w-4xl px-3 py-2 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
			<Info class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
			<p class="leading-relaxed text-[11px]">
				<strong>Tips Cetak Presisi Penuh:</strong> Pada jendela cetak browser, atur <strong>Margins</strong> ke <strong>"None" (Tanpa Margin)</strong> dan centang opsi <strong>"Background graphics"</strong> agar garis bingkai dan ornamen sertifikat menempel presisi ke tepi kertas A4 tanpa sisa ruang putih.
			</p>
		</div>
	{/if}

	{#if currentLayout === 'landscape'}
		{#if isEmerald}
			<!-- ======================================================== -->
			<!-- MODERN EMERALD LANDSCAPE CANVAS (A4 Standar Universitas) -->
			<!-- ======================================================== -->
			<div
				id="certificate-print-area"
				class="certificate-sheet cert-theme-emerald relative w-full max-w-4xl aspect-[1.414/1] bg-white text-slate-900 shadow-2xl rounded-xs overflow-hidden flex flex-col justify-between border border-slate-200"
				style="font-family: 'Times New Roman', Georgia, serif;"
			>
				<!-- Vector Geometric Waves: Top-Left & Top Banner -->
				<svg class="absolute top-0 left-0 w-full h-[18%] pointer-events-none select-none z-0" viewBox="0 0 1000 130" preserveAspectRatio="none">
					<!-- Energetic Gold/Amber Swoop underneath on the left -->
					<path d="M 0,0 L 290,0 C 230,45 180,85 110,118 C 50,135 15,130 0,130 Z" fill="#f59e0b" />
					<path d="M 0,0 L 250,0 C 190,40 140,80 80,110 C 30,125 10,125 0,125 Z" fill="#fbbf24" opacity="0.6" />

					<!-- Emerald Green Top Banner (spans full width across top edge) -->
					<path d="M 0,0 L 1000,0 L 1000,24 C 840,20 640,32 440,18 C 260,5 110,32 0,62 Z" fill="#007a3d" />
					<path d="M 0,0 L 180,0 C 120,20 60,38 0,50 Z" fill="#005a2b" opacity="0.5" />
				</svg>

				<!-- Vector Geometric Waves: Bottom Edge Banner -->
				<svg class="absolute bottom-0 left-0 w-full h-[16%] pointer-events-none select-none z-0" viewBox="0 0 1000 115" preserveAspectRatio="none">
					<!-- Light Emerald Wave Accent -->
					<path d="M 0,115 L 1000,115 L 1000,45 C 800,20 600,60 380,30 C 220,8 100,55 0,38 Z" fill="#00964b" opacity="0.35" />
					<!-- Deep Emerald Wave Accent -->
					<path d="M 0,115 L 1000,115 L 1000,35 C 750,55 520,20 300,52 C 160,75 60,38 0,55 Z" fill="#007a3d" />
					<!-- Dark Emerald Bottom Swoop -->
					<path d="M 0,115 L 380,115 C 240,92 110,105 0,85 Z" fill="#005a2b" opacity="0.6" />
				</svg>

				<!-- Center University Emblem Watermark -->
				<div class="absolute inset-0 flex items-center justify-center opacity-[0.045] pointer-events-none select-none z-0">
					<svg class="w-96 h-96 text-emerald-950" viewBox="0 0 200 200" fill="currentColor">
						<circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="6 3" />
						<circle cx="100" cy="100" r="82" fill="none" stroke="currentColor" stroke-width="2" />
						<polygon points="100,24 119,70 168,70 129,99 144,145 100,117 56,145 71,99 32,70 81,70" fill="none" stroke="currentColor" stroke-width="2.5" />
						<circle cx="100" cy="100" r="35" fill="none" stroke="currentColor" stroke-width="2" />
						<path d="M 68,100 A 32,32 0 0,0 132,100 A 32,32 0 0,1 68,100" />
					</svg>
				</div>

				<!-- Content Container -->
				<div class="relative z-10 flex flex-col justify-between h-full p-6 sm:p-9 pt-4 sm:pt-6">
					<!-- Top Header: Logos & Ornate Fraktur Title -->
					<div class="text-center space-y-1">
						{#if template.logoUrl}
							<div class="flex items-center justify-center">
								<img src={template.logoUrl} alt="Logo Institusi" class="max-h-12 sm:max-h-14 object-contain" />
							</div>
						{:else}
							<div class="flex items-center justify-center gap-2">
								<Award class="w-7 h-7 text-[#007a3d]" />
								<h3 class="text-xs sm:text-sm font-semibold tracking-widest text-[#007a3d] uppercase">
									{template.issuerName}
								</h3>
							</div>
						{/if}

						<!-- Ornate Fraktur "Sertifikat" Title -->
						<div class="flex justify-center items-center pt-0.5">
							<svg viewBox="0 0 600 70" class="w-full max-w-sm sm:max-w-md h-12 sm:h-16">
								<defs>
									<linearGradient id="certGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
										<stop offset="0%" stop-color="#fef08a" />
										<stop offset="25%" stop-color="#fde047" />
										<stop offset="55%" stop-color="#eab308" />
										<stop offset="85%" stop-color="#ca8a04" />
										<stop offset="100%" stop-color="#854d0e" />
									</linearGradient>
								</defs>
								<text
									x="50%"
									y="54"
									text-anchor="middle"
									font-family="'UnifrakturMaguntia', 'Playfair Display', Georgia, serif"
									font-size="62"
									font-weight="bold"
									fill="url(#certGoldGrad)"
									stroke="#0f172a"
									stroke-width="2.6"
									stroke-linejoin="round"
									paint-order="stroke fill"
								>
									{template.credentialTitle || 'Sertifikat'}
								</text>
							</svg>
						</div>

						<!-- Certificate Number -->
						<p class="font-serif text-[11px] sm:text-xs font-semibold tracking-wider text-slate-800 -mt-1">
							No. {certificate.certificateNumber}
						</p>

						<!-- Salutation -->
						<p class="text-[11px] sm:text-xs text-slate-700 tracking-wide pt-0.5">
							Ucapan terima kasih dan penghargaan diberikan kepada
						</p>
					</div>

					<!-- Middle Body: Recipient, Role Badge & Description -->
					<div class="text-center space-y-1 sm:space-y-1.5 py-1">
						<!-- Recipient Name -->
						<h2 class="text-xl sm:text-3xl font-serif font-bold text-slate-900 tracking-tight">
							{certificate.recipientName}
						</h2>

						<!-- Role Context & Badge -->
						<div class="space-y-0.5">
							<p class="text-[11px] sm:text-xs text-slate-700">
								Atas partisipasinya sebagai
							</p>
							<div class="text-base sm:text-lg font-bold text-[#007a3d] font-sans tracking-wide">
								Peserta
							</div>
						</div>

						<!-- Event / Competency Statement -->
						<div class="max-w-2xl mx-auto px-4">
							<p class="text-[10.5px] sm:text-xs text-slate-800 leading-relaxed font-serif">
								{certificate.achievementText || template.defaultTemplateText || `Pelatihan Calon Auditor dan Penguatan Auditor yang diselenggarakan oleh ${template.issuerName}.`}
							</p>
						</div>
					</div>

					<!-- Bottom: Dual Signatories & Verification QR -->
					<div class="grid grid-cols-3 items-end pt-2 pb-1">
						<!-- Left Signatory: Pihak 1 (e.g. Ketua LP3M) -->
						<div class="text-center font-sans relative">
							<p class="text-xs font-semibold text-slate-800">{template.signerTitle}</p>

							<div class="h-11 sm:h-12 flex items-center justify-center relative my-0.5">
								<!-- Stamp Overlay (overlapping signature) -->
								{#if template.stampUrl}
									<img
										src={template.stampUrl}
										alt="Stempel Resmi"
										class="absolute -top-1 left-3 sm:left-6 w-14 h-14 sm:w-16 sm:h-16 object-contain pointer-events-none opacity-85 mix-blend-multiply filter contrast-125 z-0"
									/>
								{/if}
								{#if template.signatureUrl}
									<img
										src={template.signatureUrl}
										alt="Signature 1"
										class="max-h-11 sm:max-h-12 object-contain relative z-10"
									/>
								{/if}
							</div>

							<p class="font-bold text-xs sm:text-sm text-slate-900 underline underline-offset-2">
								{template.signerName}
							</p>
							{#if template.signerIdNumber}
								<p class="text-[9px] font-mono text-slate-600 mt-0.5">{template.signerIdNumber}</p>
							{/if}
						</div>

						<!-- Center: Compact QR Code Verification -->
						<div class="flex flex-col items-center justify-center font-sans pb-0.5">
							<div class="w-10 h-10 sm:w-11 sm:h-11 bg-white p-0.5 rounded border border-slate-200 shadow-2xs shrink-0 flex items-center justify-center">
								{#if qrSvg}
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									{@html qrSvg}
								{:else}
									<QrCode class="w-6 h-6 text-slate-400" />
								{/if}
							</div>
							<p class="font-mono text-[7px] text-slate-600 font-semibold mt-0.5">
								{certificate.certificateNumber}
							</p>
							<p class="text-[6.5px] text-slate-400 leading-tight">
								Pindai untuk verifikasi
							</p>
						</div>

						<!-- Right Signatory: Pihak 2 (e.g. Purwokerto, Date & Rektor) -->
						<div class="text-center font-sans relative">
							<p class="text-[10px] sm:text-[11px] text-slate-600 font-medium">
								Purwokerto, {formatDate(certificate.issueDate)}
							</p>
							<p class="text-xs font-semibold text-slate-800">{template.secondSignerTitle || 'Rektor'}</p>

							<div class="h-11 sm:h-12 flex items-center justify-center relative my-0.5">
								<!-- Stamp Overlay (overlapping signature) -->
								{#if template.stampUrl}
									<img
										src={template.stampUrl}
										alt="Stempel Resmi"
										class="absolute -top-1 left-3 sm:left-6 w-14 h-14 sm:w-16 sm:h-16 object-contain pointer-events-none opacity-85 mix-blend-multiply filter contrast-125 z-0"
									/>
								{/if}
								{#if template.secondSignatureUrl}
									<img
										src={template.secondSignatureUrl}
										alt="Signature 2"
										class="max-h-11 sm:max-h-12 object-contain relative z-10"
									/>
								{/if}
							</div>

							<p class="font-bold text-xs sm:text-sm text-slate-900 underline underline-offset-2">
								{template.secondSignerName || '-'}
							</p>
							{#if template.secondSignerIdNumber}
								<p class="text-[9px] font-mono text-slate-600 mt-0.5">{template.secondSignerIdNumber}</p>
							{/if}
						</div>
					</div>
				</div>
			</div>
		{:else}
			<!-- ============================================== -->
			<!-- CLASSIC NAVY LANDSCAPE CANVAS (A4 Garis Ganda) -->
			<!-- ============================================== -->
			<div
				id="certificate-print-area"
				class="certificate-sheet relative w-full max-w-4xl aspect-[1.414/1] bg-[#fdfbf7] text-slate-900 shadow-2xl rounded-xs overflow-hidden p-8 sm:p-12 flex flex-col justify-between border-8 border-double border-[#1e293b]"
				style="font-family: Georgia, 'Times New Roman', serif;"
			>
				<!-- Ornate Border Layer -->
				<div class="absolute inset-2 border-2 border-[#b45309]/60 pointer-events-none"></div>
				<div class="absolute inset-3 border border-[#b45309]/30 pointer-events-none"></div>

				<!-- Corner Ornaments -->
				<div class="absolute top-4 left-4 w-12 h-12 border-t-2 border-l-2 border-[#b45309] pointer-events-none"></div>
				<div class="absolute top-4 right-4 w-12 h-12 border-t-2 border-r-2 border-[#b45309] pointer-events-none"></div>
				<div class="absolute bottom-4 left-4 w-12 h-12 border-b-2 border-l-2 border-[#b45309] pointer-events-none"></div>
				<div class="absolute bottom-4 right-4 w-12 h-12 border-b-2 border-r-2 border-[#b45309] pointer-events-none"></div>

				<!-- Subtle Watermark Background Icon -->
				<div class="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none">
					<Award class="w-96 h-96 text-slate-900" />
				</div>

				<!-- Header: Logo, Issuer Name & Credential Title -->
				<div class="relative z-10 text-center space-y-1.5">
					{#if template.logoUrl}
						<div class="flex items-center justify-center gap-3">
							<img src={template.logoUrl} alt="Logo Institusi" class="max-h-12 object-contain" />
							<div class="text-left">
								<h3 class="text-xs sm:text-sm font-semibold tracking-widest text-[#b45309] uppercase leading-tight">
									{template.issuerName}
								</h3>
							</div>
						</div>
					{:else}
						<div class="flex items-center justify-center gap-3">
							<Award class="w-7 h-7 text-[#b45309]" />
							<h3 class="text-xs sm:text-sm font-semibold tracking-widest text-[#b45309] uppercase">
								{template.issuerName}
							</h3>
							<Award class="w-7 h-7 text-[#b45309]" />
						</div>
					{/if}

					<h1 class="text-xl sm:text-3xl font-bold tracking-wider text-[#0f172a] uppercase pt-1">
						{template.credentialTitle}
					</h1>

					<div class="w-24 h-0.5 bg-[#b45309] mx-auto opacity-70"></div>

					<p class="text-[11px] sm:text-xs tracking-widest text-slate-500 uppercase pt-0.5 font-sans">
						Diberikan dengan bangga kepada:
					</p>
				</div>

				<!-- Main Recipient & Achievement -->
				<div class="relative z-10 text-center space-y-2.5 py-1">
					<!-- Recipient Name -->
					<div class="border-b-2 border-slate-300 pb-1 mx-auto max-w-lg">
						<h2 class="text-2xl sm:text-4xl font-bold tracking-tight text-[#0f172a] capitalize">
							{certificate.recipientName}
						</h2>
					</div>

					{#if certificate.recipientIdentifier}
						<p class="text-xs text-slate-600 font-sans tracking-wide">
							ID / Nomor Identitas: <span class="font-mono font-semibold">{certificate.recipientIdentifier}</span>
						</p>
					{/if}

					<!-- Event / Competency -->
					<p class="text-xs sm:text-sm text-slate-700 max-w-2xl mx-auto leading-relaxed px-4">
						{certificate.achievementText || template.defaultTemplateText || `Atas kelulusan dan keberhasilan menyelesaikan kegiatan ${certificate.courseOrEventName}.`}
					</p>

					<div class="pt-0.5">
						<span class="inline-block px-3 py-1 rounded bg-[#b45309]/10 text-[#b45309] font-sans font-bold text-xs sm:text-sm tracking-wide">
							{certificate.courseOrEventName}
						</span>
					</div>
				</div>

				<!-- Footer: Signatories, Stamp and QR Verification -->
				<div class="relative z-10 grid grid-cols-3 items-end pt-3 border-t border-slate-200">
					{#if template.enableSecondSigner}
						<!-- DUAL SIGNATORY MODE -->
						<!-- Col 1: Signatory 1 (Left) -->
						<div class="text-center font-sans">
							<div class="h-12 flex items-end justify-center">
								{#if template.signatureUrl}
									<img src={template.signatureUrl} alt="Signature 1" class="max-h-12 object-contain" />
								{/if}
							</div>
							<div class="border-t border-slate-400 pt-1 mt-1 inline-block min-w-36">
								<p class="font-bold text-xs sm:text-sm text-slate-900">{template.signerName}</p>
								<p class="text-[10px] text-slate-500">{template.signerTitle}</p>
								{#if template.signerIdNumber}
									<p class="text-[9px] font-mono text-slate-600 mt-0.5">{template.signerIdNumber}</p>
								{/if}
							</div>
						</div>

						<!-- Col 2: Center (Stamp, QR, and Date) -->
						<div class="relative flex flex-col items-center justify-center font-sans">
							{#if template.stampUrl}
								<div class="w-14 h-14 sm:w-16 sm:h-16 mb-1 flex items-center justify-center">
									<img src={template.stampUrl} alt="Stempel Resmi" class="max-h-full max-w-full object-contain filter contrast-125" />
								</div>
							{/if}

							<div class="w-12 h-12 sm:w-14 sm:h-14 bg-white p-1 rounded border border-slate-300 shadow-2xs shrink-0 flex items-center justify-center">
								{#if qrSvg}
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									{@html qrSvg}
								{:else}
									<QrCode class="w-7 h-7 text-slate-400" />
								{/if}
							</div>
							<p class="font-mono text-[7.5px] sm:text-[8px] text-slate-600 font-semibold mt-1">
								{certificate.certificateNumber}
							</p>
							<p class="text-[7px] text-slate-400 leading-tight">
								Pindai untuk verifikasi
							</p>
							<p class="text-[8px] text-slate-500 mt-0.5 font-medium">
								Terbit: {formatDate(certificate.issueDate)}
							</p>
						</div>

						<!-- Col 3: Signatory 2 (Right) -->
						<div class="text-center font-sans">
							<div class="h-12 flex items-end justify-center">
								{#if template.secondSignatureUrl}
									<img src={template.secondSignatureUrl} alt="Signature 2" class="max-h-12 object-contain" />
								{/if}
							</div>
							<div class="border-t border-slate-400 pt-1 mt-1 inline-block min-w-36">
								<p class="font-bold text-xs sm:text-sm text-slate-900">{template.secondSignerName || '-'}</p>
								<p class="text-[10px] text-slate-500">{template.secondSignerTitle || '-'}</p>
								{#if template.secondSignerIdNumber}
									<p class="text-[9px] font-mono text-slate-600 mt-0.5">{template.secondSignerIdNumber}</p>
								{/if}
							</div>
						</div>
					{:else}
						<!-- SINGLE SIGNATORY MODE -->
						<!-- Col 1: Scannable QR Code Verification -->
						<div class="flex flex-col items-start font-sans">
							<div class="w-14 h-14 sm:w-16 sm:h-16 bg-white p-1 rounded border border-slate-300 shadow-2xs shrink-0 flex items-center justify-center">
								{#if qrSvg}
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									{@html qrSvg}
								{:else}
									<QrCode class="w-8 h-8 text-slate-400" />
								{/if}
							</div>
							<p class="font-mono text-[8px] sm:text-[8.5px] text-slate-600 font-semibold mt-1">
								{certificate.certificateNumber}
							</p>
							<p class="text-[7.5px] sm:text-[8px] text-slate-400 leading-tight">
								Pindai untuk verifikasi
							</p>
						</div>

						<!-- Col 2: Center: Stamp & Issue Date -->
						<div class="relative flex flex-col items-center justify-center font-sans">
							{#if template.stampUrl}
								<div class="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center mb-1">
									<img src={template.stampUrl} alt="Stempel Resmi" class="max-h-full max-w-full object-contain filter contrast-125" />
								</div>
							{/if}
							<p class="text-[9px] text-slate-500 font-medium">
								Terbit: {formatDate(certificate.issueDate)}
							</p>
						</div>

						<!-- Col 3: Official Signatory -->
						<div class="text-center font-sans">
							<div class="h-10 sm:h-12 flex items-end justify-center">
								{#if template.signatureUrl}
									<img src={template.signatureUrl} alt="Signature" class="max-h-12 object-contain" />
								{/if}
							</div>
							<div class="border-t border-slate-400 pt-1 mt-1 inline-block min-w-36">
								<p class="font-bold text-xs sm:text-sm text-slate-900">{template.signerName}</p>
								<p class="text-[10px] text-slate-500">{template.signerTitle}</p>
								{#if template.signerIdNumber}
									<p class="text-[9px] font-mono text-slate-600 mt-0.5">{template.signerIdNumber}</p>
								{/if}
							</div>
						</div>
					{/if}
				</div>
			</div>
		{/if}
	{:else}
		{#if isEmerald}
			<!-- ======================================================= -->
			<!-- MODERN EMERALD PORTRAIT CANVAS (A4 Tegak - Universitas) -->
			<!-- ======================================================= -->
			<div
				id="certificate-print-area"
				class="certificate-sheet cert-theme-emerald relative w-full max-w-xl aspect-[1/1.414] bg-white text-slate-900 shadow-2xl rounded-xs overflow-hidden flex flex-col justify-between border border-slate-200"
				style="font-family: 'Times New Roman', Georgia, serif;"
			>
				<!-- Vector Waves: Top Banner -->
				<svg class="absolute top-0 left-0 w-full h-[14%] pointer-events-none select-none z-0" viewBox="0 0 707 130" preserveAspectRatio="none">
					<path d="M 0,0 L 220,0 C 170,40 130,80 80,110 C 30,130 10,130 0,130 Z" fill="#f59e0b" />
					<path d="M 0,0 L 190,0 C 140,35 100,70 60,100 C 20,115 10,115 0,115 Z" fill="#fbbf24" opacity="0.6" />
					<path d="M 0,0 L 707,0 L 707,22 C 570,18 430,30 280,16 C 160,5 70,28 0,55 Z" fill="#007a3d" />
					<path d="M 0,0 L 140,0 C 90,18 40,32 0,42 Z" fill="#005a2b" opacity="0.5" />
				</svg>

				<!-- Vector Waves: Bottom Banner -->
				<svg class="absolute bottom-0 left-0 w-full h-[12%] pointer-events-none select-none z-0" viewBox="0 0 707 115" preserveAspectRatio="none">
					<path d="M 0,115 L 707,115 L 707,45 C 550,20 400,60 250,30 C 150,8 60,55 0,38 Z" fill="#00964b" opacity="0.35" />
					<path d="M 0,115 L 707,115 L 707,35 C 500,55 350,18 200,50 C 100,70 40,35 0,55 Z" fill="#007a3d" />
					<path d="M 0,115 L 260,115 C 160,92 70,105 0,85 Z" fill="#005a2b" opacity="0.6" />
				</svg>

				<!-- Center Watermark Emblem -->
				<div class="absolute inset-0 flex items-center justify-center opacity-[0.045] pointer-events-none select-none z-0">
					<svg class="w-80 h-80 text-emerald-950" viewBox="0 0 200 200" fill="currentColor">
						<circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="6 3" />
						<circle cx="100" cy="100" r="82" fill="none" stroke="currentColor" stroke-width="2" />
						<polygon points="100,24 119,70 168,70 129,99 144,145 100,117 56,145 71,99 32,70 81,70" fill="none" stroke="currentColor" stroke-width="2.5" />
						<circle cx="100" cy="100" r="35" fill="none" stroke="currentColor" stroke-width="2" />
					</svg>
				</div>

				<!-- Content Container -->
				<div class="relative z-10 flex flex-col justify-between h-full p-6 sm:p-8 pt-4 sm:pt-6">
					<!-- Top Header: Logo, Fraktur Title & Credential No -->
					<div class="text-center space-y-1">
						{#if template.logoUrl}
							<div class="flex items-center justify-center">
								<img src={template.logoUrl} alt="Logo Institusi" class="max-h-11 sm:max-h-12 object-contain" />
							</div>
						{:else}
							<div class="flex items-center justify-center gap-2">
								<Award class="w-6 h-6 text-[#007a3d]" />
								<h3 class="text-xs font-semibold tracking-widest text-[#007a3d] uppercase">
									{template.issuerName}
								</h3>
							</div>
						{/if}

						<div class="flex justify-center items-center pt-0.5">
							<svg viewBox="0 0 600 70" class="w-full max-w-xs sm:max-w-sm h-11 sm:h-14">
								<defs>
									<linearGradient id="certGoldGradPort" x1="0%" y1="0%" x2="0%" y2="100%">
										<stop offset="0%" stop-color="#fef08a" />
										<stop offset="25%" stop-color="#fde047" />
										<stop offset="55%" stop-color="#eab308" />
										<stop offset="85%" stop-color="#ca8a04" />
										<stop offset="100%" stop-color="#854d0e" />
									</linearGradient>
								</defs>
								<text
									x="50%"
									y="54"
									text-anchor="middle"
									font-family="'UnifrakturMaguntia', 'Playfair Display', Georgia, serif"
									font-size="62"
									font-weight="bold"
									fill="url(#certGoldGradPort)"
									stroke="#0f172a"
									stroke-width="2.6"
									stroke-linejoin="round"
									paint-order="stroke fill"
								>
									{template.credentialTitle || 'Sertifikat'}
								</text>
							</svg>
						</div>

						<p class="font-serif text-[10.5px] sm:text-xs font-semibold tracking-wider text-slate-800 -mt-1">
							No. {certificate.certificateNumber}
						</p>

						<p class="text-[10px] sm:text-[11px] text-slate-700 tracking-wide pt-0.5">
							Ucapan terima kasih dan penghargaan diberikan kepada
						</p>
					</div>

					<!-- Middle: Recipient & Description -->
					<div class="text-center space-y-1.5 py-1">
						<h2 class="text-xl sm:text-2xl font-serif font-bold text-slate-900 tracking-tight">
							{certificate.recipientName}
						</h2>

						<div class="space-y-0.5">
							<p class="text-[10.5px] sm:text-xs text-slate-700">
								Atas partisipasinya sebagai
							</p>
							<div class="text-sm sm:text-base font-bold text-[#007a3d] font-sans tracking-wide">
								Peserta
							</div>
						</div>

						<div class="max-w-md mx-auto px-2">
							<p class="text-[10.5px] sm:text-xs text-slate-800 leading-relaxed font-serif">
								{certificate.achievementText || template.defaultTemplateText || `Pelatihan Calon Auditor dan Penguatan Auditor yang diselenggarakan oleh ${template.issuerName}.`}
							</p>
						</div>
					</div>

					<!-- Bottom: Dual Signatories & Verification QR in Portrait -->
					<div class="space-y-2 pt-2 border-t border-slate-100">
						<div class="grid grid-cols-2 items-end">
							<!-- Signatory 1 -->
							<div class="text-center font-sans relative pr-2">
								<p class="text-[11px] font-semibold text-slate-800">{template.signerTitle}</p>
								<div class="h-10 flex items-center justify-center relative my-0.5">
									{#if template.stampUrl}
										<img
											src={template.stampUrl}
											alt="Stempel Resmi"
											class="absolute -top-1 left-1 sm:left-4 w-12 h-12 object-contain pointer-events-none opacity-85 mix-blend-multiply filter contrast-125 z-0"
										/>
									{/if}
									{#if template.signatureUrl}
										<img
											src={template.signatureUrl}
											alt="Signature 1"
											class="max-h-10 object-contain relative z-10"
										/>
									{/if}
								</div>
								<p class="font-bold text-xs text-slate-900 underline underline-offset-2">
									{template.signerName}
								</p>
								{#if template.signerIdNumber}
									<p class="text-[8.5px] font-mono text-slate-600">{template.signerIdNumber}</p>
								{/if}
							</div>

							<!-- Signatory 2 -->
							<div class="text-center font-sans relative pl-2">
								<p class="text-[9.5px] text-slate-600 font-medium">
									Purwokerto, {formatDate(certificate.issueDate)}
								</p>
								<p class="text-[11px] font-semibold text-slate-800">{template.secondSignerTitle || 'Rektor'}</p>
								<div class="h-10 flex items-center justify-center relative my-0.5">
									{#if template.stampUrl}
										<img
											src={template.stampUrl}
											alt="Stempel Resmi"
											class="absolute -top-1 left-1 sm:left-4 w-12 h-12 object-contain pointer-events-none opacity-85 mix-blend-multiply filter contrast-125 z-0"
										/>
									{/if}
									{#if template.secondSignatureUrl}
										<img
											src={template.secondSignatureUrl}
											alt="Signature 2"
											class="max-h-10 object-contain relative z-10"
										/>
									{/if}
								</div>
								<p class="font-bold text-xs text-slate-900 underline underline-offset-2">
									{template.secondSignerName || '-'}
								</p>
								{#if template.secondSignerIdNumber}
									<p class="text-[8.5px] font-mono text-slate-600">{template.secondSignerIdNumber}</p>
								{/if}
							</div>
						</div>

						<!-- Compact QR Code Centered -->
						<div class="flex flex-col items-center justify-center font-sans pt-0.5">
							<div class="w-9 h-9 bg-white p-0.5 rounded border border-slate-200 shadow-2xs shrink-0 flex items-center justify-center">
								{#if qrSvg}
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									{@html qrSvg}
								{:else}
									<QrCode class="w-5 h-5 text-slate-400" />
								{/if}
							</div>
							<p class="font-mono text-[7px] text-slate-600 font-semibold mt-0.5">
								{certificate.certificateNumber}
							</p>
							<p class="text-[6.5px] text-slate-400 leading-tight">
								Pindai untuk verifikasi
							</p>
						</div>
					</div>
				</div>
			</div>
		{:else}
			<!-- ============================================== -->
			<!-- CLASSIC NAVY PORTRAIT CANVAS (A4 Tegak Formal) -->
			<!-- ============================================== -->
			<div
				id="certificate-print-area"
				class="certificate-sheet relative w-full max-w-xl aspect-[1/1.414] bg-[#fdfbf7] text-slate-900 shadow-2xl rounded-xs overflow-hidden p-8 sm:p-10 flex flex-col justify-between border-8 border-double border-[#1e293b]"
				style="font-family: Georgia, 'Times New Roman', serif;"
			>
				<!-- Ornate Border Layer -->
				<div class="absolute inset-2 border-2 border-[#b45309]/60 pointer-events-none"></div>
				<div class="absolute inset-3 border border-[#b45309]/30 pointer-events-none"></div>

				<!-- Corner Ornaments -->
				<div class="absolute top-4 left-4 w-10 h-10 border-t-2 border-l-2 border-[#b45309] pointer-events-none"></div>
				<div class="absolute top-4 right-4 w-10 h-10 border-t-2 border-r-2 border-[#b45309] pointer-events-none"></div>
				<div class="absolute bottom-4 left-4 w-10 h-10 border-b-2 border-l-2 border-[#b45309] pointer-events-none"></div>
				<div class="absolute bottom-4 right-4 w-10 h-10 border-b-2 border-r-2 border-[#b45309] pointer-events-none"></div>

				<!-- Subtle Watermark Background Icon -->
				<div class="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none">
					<Award class="w-80 h-80 text-slate-900" />
				</div>

				<!-- Header: Logo, Issuer Name & Credential Title -->
				<div class="relative z-10 text-center space-y-1.5 pt-1">
					{#if template.logoUrl}
						<div class="flex items-center justify-center gap-2">
							<img src={template.logoUrl} alt="Logo Institusi" class="max-h-10 object-contain" />
							<h3 class="text-xs font-semibold tracking-widest text-[#b45309] uppercase">
								{template.issuerName}
							</h3>
						</div>
					{:else}
						<div class="flex items-center justify-center gap-2">
							<Award class="w-6 h-6 text-[#b45309]" />
							<h3 class="text-xs font-semibold tracking-widest text-[#b45309] uppercase">
								{template.issuerName}
							</h3>
							<Award class="w-6 h-6 text-[#b45309]" />
						</div>
					{/if}

					<h1 class="text-lg sm:text-2xl font-bold tracking-wider text-[#0f172a] uppercase pt-0.5">
						{template.credentialTitle}
					</h1>

					<div class="w-20 h-0.5 bg-[#b45309] mx-auto opacity-70"></div>

					<p class="text-[10px] sm:text-[11px] tracking-widest text-slate-500 uppercase pt-0.5 font-sans">
						Diberikan dengan bangga kepada:
					</p>
				</div>

				<!-- Main Recipient & Achievement -->
				<div class="relative z-10 text-center space-y-2 py-2">
					<!-- Recipient Name -->
					<div class="border-b-2 border-slate-300 pb-1 mx-auto max-w-md">
						<h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-[#0f172a] capitalize">
							{certificate.recipientName}
						</h2>
					</div>

					{#if certificate.recipientIdentifier}
						<p class="text-[11px] text-slate-600 font-sans tracking-wide">
							ID / Nomor Identitas: <span class="font-mono font-semibold">{certificate.recipientIdentifier}</span>
						</p>
					{/if}

					<!-- Event / Competency Statement -->
					<p class="text-xs sm:text-[13px] text-slate-700 max-w-md mx-auto leading-relaxed px-2">
						{certificate.achievementText || template.defaultTemplateText || `Atas kelulusan dan keberhasilan menyelesaikan kegiatan ${certificate.courseOrEventName}.`}
					</p>

					<div class="pt-0.5">
						<span class="inline-block px-3.5 py-1.5 rounded-lg bg-[#b45309]/10 text-[#b45309] font-sans font-bold text-xs tracking-wide">
							{certificate.courseOrEventName}
						</span>
					</div>
				</div>

				<!-- Center Emblem: Stamp & Date -->
				<div class="relative z-10 flex flex-col items-center justify-center py-1 font-sans">
					{#if template.stampUrl}
						<div class="w-16 h-16 flex items-center justify-center mb-1">
							<img src={template.stampUrl} alt="Stempel Resmi" class="max-h-full max-w-full object-contain filter contrast-125" />
						</div>
					{/if}

					<p class="text-[9px] text-slate-500 font-medium">
						Tanggal Terbit: {formatDate(certificate.issueDate)}
					</p>
				</div>

				<!-- Footer: Signatories & Verification -->
				{#if template.enableSecondSigner}
					<!-- DUAL SIGNATORY IN PORTRAIT -->
					<div class="relative z-10 space-y-3 pt-2 border-t border-slate-200 font-sans">
						<div class="grid grid-cols-2 items-end">
							<!-- Signer 1 -->
							<div class="text-center pr-2">
								<div class="h-10 flex items-end justify-center">
									{#if template.signatureUrl}
										<img src={template.signatureUrl} alt="Signature 1" class="max-h-10 object-contain" />
									{/if}
								</div>
								<div class="border-t border-slate-400 pt-1 mt-1 inline-block min-w-32">
									<p class="font-bold text-xs text-slate-900">{template.signerName}</p>
									<p class="text-[10px] text-slate-500">{template.signerTitle}</p>
									{#if template.signerIdNumber}
										<p class="text-[8.5px] font-mono text-slate-600">{template.signerIdNumber}</p>
									{/if}
								</div>
							</div>

							<!-- Signer 2 -->
							<div class="text-center pl-2">
								<div class="h-10 flex items-end justify-center">
									{#if template.secondSignatureUrl}
										<img src={template.secondSignatureUrl} alt="Signature 2" class="max-h-10 object-contain" />
									{/if}
								</div>
								<div class="border-t border-slate-400 pt-1 mt-1 inline-block min-w-32">
									<p class="font-bold text-xs text-slate-900">{template.secondSignerName || '-'}</p>
									<p class="text-[10px] text-slate-500">{template.secondSignerTitle || '-'}</p>
									{#if template.secondSignerIdNumber}
										<p class="text-[8.5px] font-mono text-slate-600">{template.secondSignerIdNumber}</p>
									{/if}
								</div>
							</div>
						</div>

						<div class="flex flex-col items-center justify-center text-center font-sans pt-1">
							<div class="w-11 h-11 bg-white p-1 rounded border border-slate-300 shadow-2xs shrink-0 flex items-center justify-center">
								{#if qrSvg}
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									{@html qrSvg}
								{:else}
									<QrCode class="w-6 h-6 text-slate-400" />
								{/if}
							</div>
							<p class="font-mono text-[7.5px] text-slate-600 font-semibold mt-1">
								{certificate.certificateNumber}
							</p>
							<p class="text-[7px] text-slate-400 leading-tight">
								Pindai untuk verifikasi
							</p>
						</div>
					</div>
				{:else}
					<!-- SINGLE SIGNATORY IN PORTRAIT -->
					<div class="relative z-10 grid grid-cols-2 items-end pt-3 pb-1 border-t border-slate-200">
						<!-- Left: Scannable QR Code Verification -->
						<div class="flex flex-col items-start font-sans">
							<div class="w-12 h-12 sm:w-14 sm:h-14 bg-white p-1 rounded border border-slate-300 shadow-2xs shrink-0 flex items-center justify-center">
								{#if qrSvg}
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									{@html qrSvg}
								{:else}
									<QrCode class="w-7 h-7 text-slate-400" />
								{/if}
							</div>
							<p class="font-mono text-[8px] text-slate-600 font-semibold mt-1">
								{certificate.certificateNumber}
							</p>
							<p class="text-[7.5px] text-slate-400 leading-tight">
								Pindai untuk verifikasi
							</p>
						</div>

						<!-- Right: Signatory -->
						<div class="text-right font-sans pr-1">
							<div class="h-9 sm:h-10 flex items-end justify-end">
								{#if template.signatureUrl}
									<img src={template.signatureUrl} alt="Signature" class="max-h-10 object-contain" />
								{/if}
							</div>
							<div class="border-t border-slate-400 pt-1 mt-1 inline-block min-w-36">
								<p class="font-bold text-xs text-slate-900">{template.signerName}</p>
								<p class="text-[10px] text-slate-500">{template.signerTitle}</p>
								{#if template.signerIdNumber}
									<p class="text-[8.5px] font-mono text-slate-600">{template.signerIdNumber}</p>
								{/if}
							</div>
						</div>
					</div>
				{/if}
			</div>
		{/if}
	{/if}
</div>

<style>
	@media print {
		:global(html),
		:global(body) {
			background: #fdfbf7 !important;
			color: black !important;
			margin: 0 !important;
			padding: 0 !important;
			overflow: hidden !important;
			width: 100% !important;
			height: 100% !important;
		}

		/* Hide absolutely everything in page */
		:global(body *) {
			visibility: hidden !important;
		}

		/* Show ONLY the certificate print sheet and all its internal elements */
		:global(#certificate-print-area),
		:global(#certificate-print-area *) {
			visibility: visible !important;
		}

		:global(#certificate-print-area) {
			position: fixed !important;
			inset: 0 !important;
			width: 100vw !important;
			height: 100vh !important;
			max-width: 100vw !important;
			max-height: 100vh !important;
			min-width: 100vw !important;
			min-height: 100vh !important;
			aspect-ratio: auto !important;
			margin: 0 !important;
			box-shadow: none !important;
			border: 8px double #1e293b !important;
			background-color: #fdfbf7 !important;
			border-radius: 0 !important;
			box-sizing: border-box !important;
			z-index: 9999999 !important;
			-webkit-print-color-adjust: exact !important;
			print-color-adjust: exact !important;
			page-break-inside: avoid !important;
			page-break-after: avoid !important;
			break-inside: avoid !important;
			break-after: avoid !important;
			overflow: hidden !important;
			padding: 8mm 12mm !important;
		}

		:global(#certificate-print-area.cert-theme-emerald) {
			border: none !important;
			background-color: #ffffff !important;
			padding: 0mm !important;
		}
	}
</style>
