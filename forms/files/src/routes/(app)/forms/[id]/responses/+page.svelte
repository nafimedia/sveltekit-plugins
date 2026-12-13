<script lang="ts">
	import type { PageData } from './$types';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import {
		ArrowLeft,
		ChartColumn,
		Users,
		Trash,
		SquarePen,
		ChevronLeft,
		ChevronRight,
		Calendar,
		Clock,
		Mail,
		Star,
		CircleCheck,
		FileSpreadsheet,
		Inbox,
		ExternalLink,
		Table
	} from '@lucide/svelte';

	let { data }: { data: PageData } = $props();

	let activeTab = $state<'summary' | 'table' | 'individual'>('summary');
	let currentIndividualIndex = $state(0);

	// Confirmation modal for submission deletion
	let confirmDeleteOpen = $state(false);
	let submissionToDeleteId = $state<string | null>(null);

	const submissions = $derived(data.submissionsData.items || []);
	const totalSubmissions = $derived(data.submissionsData.total || 0);
	const totalPages = $derived(data.submissionsData.totalPages || 1);
	const currentPage = $derived(data.currentPage || 1);
	const currentSubmission = $derived(submissions[currentIndividualIndex] || null);

	function prevSubmission() {
		if (currentIndividualIndex > 0) {
			currentIndividualIndex--;
		}
	}

	function nextSubmission() {
		if (currentIndividualIndex < submissions.length - 1) {
			currentIndividualIndex++;
		}
	}

	function viewIndividual(index: number) {
		currentIndividualIndex = index;
		activeTab = 'individual';
	}

	function requestDeleteSubmission(id: string) {
		submissionToDeleteId = id;
		confirmDeleteOpen = true;
	}

	function goToPage(p: number) {
		const q = new URLSearchParams(page.url.searchParams);
		q.set('page', p.toString());
		goto(`?${q.toString()}`);
	}
</script>

<svelte:head>
	<title>{i18n.t.forms.analyticsTab}: {data.form.title}</title>
</svelte:head>

<div class="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 text-slate-800 dark:text-slate-100">
	<!-- Top Navigation Header -->
	<header
		class="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90"
	>
		<div class="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
			<div class="flex items-center gap-3 min-w-0">
				<a
					href="/forms"
					class="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
					title="Kembali ke formulir"
				>
					<ArrowLeft class="w-5 h-5" />
				</a>
				<div class="min-w-0">
					<div class="flex items-center gap-2">
						<h1 class="text-base sm:text-lg font-bold truncate max-w-50 sm:max-w-md">
							{data.form.title}
						</h1>
						<span
							class="px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800"
						>
							{totalSubmissions} {i18n.t.forms.responses}
						</span>
					</div>
					<p class="text-xs text-slate-500 dark:text-slate-400 truncate">
						/f/{data.form.slug}
					</p>
				</div>
			</div>

			<!-- Center Tabs: Summary vs Sheet vs Individual -->
			<div class="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
				<button
					type="button"
					onclick={() => (activeTab = 'summary')}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer {activeTab ===
					'summary'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
						: 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}"
				>
					<ChartColumn class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.summaryTab}</span>
				</button>
				<button
					type="button"
					onclick={() => (activeTab = 'table')}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer {activeTab ===
					'table'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
						: 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}"
				>
					<Table class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.tableView}</span>
				</button>
				<button
					type="button"
					onclick={() => (activeTab = 'individual')}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer {activeTab ===
					'individual'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
						: 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}"
				>
					<Users class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.individualTab}</span>
				</button>
			</div>

			<!-- Right Actions -->
			<div class="flex items-center gap-2">
				<a
					href="/forms/{data.form.id}/export"
					class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-xs"
					title="Unduh seluruh data respons ke file CSV"
				>
					<FileSpreadsheet class="w-3.5 h-3.5 text-emerald-600" />
					<span>{i18n.t.forms.exportCsv}</span>
				</a>

				<a
					href="/forms/builder/{data.form.id}"
					class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
				>
					<SquarePen class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.editForm}</span>
				</a>
			</div>
		</div>
	</header>

	<main class="max-w-4xl mx-auto px-4 sm:px-6 pt-6">
		{#if totalSubmissions === 0}
			<!-- Empty State -->
			<div
				class="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
			>
				<div
					class="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center"
				>
					<Inbox class="w-7 h-7" />
				</div>
				<div>
					<h3 class="text-base font-bold text-slate-900 dark:text-white">
						{i18n.t.forms.noResponses}
					</h3>
					<p class="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
						{i18n.locale === 'id' ? 'Bagikan tautan formulir ke audiens, responden, atau pelanggan Anda untuk mulai mengumpulkan tanggapan.' : 'Share your form link with respondents to begin collecting answers.'}
					</p>
				</div>
				<div class="flex items-center justify-center gap-2 pt-2">
					<a
						href="/f/{data.form.slug}"
						target="_blank"
						class="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
					>
						<ExternalLink class="w-3.5 h-3.5" />
						<span>{i18n.locale === 'id' ? 'Uji Coba Kirim Tanggapan' : 'Test Submit Response'}</span>
					</a>
				</div>
			</div>
		{:else if activeTab === 'summary'}
			<!-- TAB 1: VISUAL ANALYTICS SUMMARY -->
			<div class="space-y-6">
				<!-- Top Stats Card -->
				<div
					class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4"
				>
					<div>
						<div class="text-2xl font-black text-indigo-600 dark:text-indigo-400">
							{totalSubmissions}
						</div>
						<div class="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
							{i18n.t.forms.totalResponses}
						</div>
					</div>
					<div class="text-xs text-slate-500">
						<span class="font-medium text-slate-700 dark:text-slate-300">{i18n.t.forms.status}:</span>
						<span class="capitalize ml-1 font-bold">{data.form.status}</span>
					</div>
				</div>

				<!-- Field Analytics Breakdown -->
				{#each data.analytics.fieldSummaries as summary (summary.field.id)}
					<div
						class="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
					>
						<div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
							<h3 class="text-sm font-bold text-slate-900 dark:text-white">
								{summary.field.label}
							</h3>
							<span class="text-xs font-medium text-slate-500">
								{summary.responseCount} {i18n.t.forms.responses}
							</span>
						</div>

						<!-- Multiple Choice / Checkboxes / Dropdown Visual Bars -->
						{#if summary.kind === 'choice' && summary.distribution}
							<div class="space-y-3 pt-1">
								{#each summary.distribution as item}
									<div class="space-y-1">
										<div class="flex items-center justify-between text-xs">
											<span class="font-medium text-slate-700 dark:text-slate-300">{item.option}</span>
											<span class="text-slate-500 font-semibold">{item.count} ({item.percentage}%)</span>
										</div>
										<div class="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden">
											<div
												class="bg-indigo-600 dark:bg-indigo-500 h-full rounded-full transition-all duration-500"
												style="width: {item.percentage}%"
											></div>
										</div>
									</div>
								{/each}
							</div>
						{:else if summary.kind === 'numeric'}
							<!-- Rating / Numeric Average & Distribution -->
							<div class="space-y-4 pt-1">
								<div class="flex items-center gap-3">
									<div
										class="px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-center"
									>
										<div class="text-2xl font-black text-amber-600 flex items-center justify-center gap-1">
											<span>{summary.average}</span>
											<Star class="w-5 h-5 fill-amber-500 inline" />
										</div>
										<div class="text-[11px] font-semibold text-amber-700 dark:text-amber-400 mt-0.5">
											{i18n.t.forms.averageScore}
										</div>
									</div>
								</div>

								{#if summary.distribution}
									<div class="space-y-2 pt-2">
										{#each summary.distribution as item}
											<div class="flex items-center gap-3 text-xs">
												<span class="w-16 font-semibold text-slate-600 dark:text-slate-400">
													{item.rating} {i18n.t.forms.scoreStars}
												</span>
												<div
													class="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden"
												>
													<div
														class="bg-amber-500 h-full rounded-full transition-all duration-500"
														style="width: {item.percentage}%"
													></div>
												</div>
												<span class="w-16 text-right font-medium text-slate-500">
													{item.count} ({item.percentage}%)
												</span>
											</div>
										{/each}
									</div>
								{/if}
							</div>
						{:else if summary.kind === 'text'}
							<!-- Text & Paragraph List -->
							<div class="space-y-2 max-h-60 overflow-y-auto pr-1">
								{#if summary.recentAnswers && summary.recentAnswers.length > 0}
									{#each summary.recentAnswers as ans}
										<div
											class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200"
										>
											{ans}
										</div>
									{/each}
								{:else}
									<p class="text-xs text-slate-400 italic">{i18n.locale === 'id' ? 'Tidak ada jawaban teks yang terisi.' : 'No text answers recorded.'}</p>
								{/if}
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{:else if activeTab === 'table'}
			<!-- TAB 2: RESPONSES SHEET / TABLE VIEW -->
			<div class="space-y-4">
				<div class="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
					<table class="w-full text-left text-xs border-collapse">
						<thead class="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-semibold">
							<tr>
								<th class="p-3.5 w-12 text-center">#</th>
								<th class="p-3.5">{i18n.t.forms.respondent}</th>
								<th class="p-3.5">Email</th>
								<th class="p-3.5">{i18n.t.forms.submissionTime}</th>
								<th class="p-3.5 text-right">{i18n.locale === 'id' ? 'Aksi' : 'Action'}</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-slate-100 dark:divide-slate-800/60">
							{#each submissions as sub, sIdx}
								<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
									<td class="p-3.5 text-center text-slate-400 font-medium">
										{(currentPage - 1) * 20 + sIdx + 1}
									</td>
									<td class="p-3.5 font-bold text-slate-900 dark:text-white">
										{sub.respondentName || (i18n.locale === 'id' ? 'Anonim' : 'Anonymous')}
									</td>
									<td class="p-3.5 text-slate-600 dark:text-slate-300">
										{sub.respondentEmail || '-'}
									</td>
									<td class="p-3.5 text-slate-500">
										{sub.submittedAt ? new Date(sub.submittedAt).toLocaleString(i18n.locale === 'id' ? 'id-ID' : 'en-US') : '-'}
									</td>
									<td class="p-3.5 text-right">
										<button
											type="button"
											onclick={() => viewIndividual(sIdx)}
											class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 cursor-pointer transition-colors"
										>
											{i18n.locale === 'id' ? 'Buka Lembar' : 'View Sheet'}
										</button>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>

				<!-- Pagination for Table -->
				{#if totalPages > 1}
					<div class="flex items-center justify-center gap-1.5 pt-2">
						{#each Array.from({ length: totalPages }, (_, i) => i + 1) as p}
							<button
								type="button"
								onclick={() => goToPage(p)}
								class="w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer {currentPage === p
									? 'bg-indigo-600 text-white shadow-xs'
									: 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'}"
							>
								{p}
							</button>
						{/each}
					</div>
				{/if}
			</div>
		{:else if activeTab === 'individual'}
			<!-- TAB 3: INDIVIDUAL RESPONSE VIEWER -->
			<div class="space-y-5">
				<!-- Navigation Controller -->
				<div
					class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3"
				>
					<div class="flex items-center gap-2">
						<button
							type="button"
							disabled={currentIndividualIndex === 0}
							onclick={prevSubmission}
							class="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
							title="Sebelumnya"
						>
							<ChevronLeft class="w-4 h-4" />
						</button>
						<span class="text-xs font-semibold px-2">
							{i18n.locale === 'id' ? 'Tanggapan' : 'Response'} {currentIndividualIndex + 1} / {submissions.length}
							{#if totalPages > 1}
								<span class="text-slate-400 font-normal">({i18n.locale === 'id' ? 'Hal' : 'Page'} {currentPage} / {totalPages})</span>
							{/if}
						</span>
						<button
							type="button"
							disabled={currentIndividualIndex === submissions.length - 1}
							onclick={nextSubmission}
							class="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
							title="Selanjutnya"
						>
							<ChevronRight class="w-4 h-4" />
						</button>
					</div>

					{#if currentSubmission}
						<button
							type="button"
							onclick={() => requestDeleteSubmission(currentSubmission.id)}
							class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
						>
							<Trash class="w-3.5 h-3.5" />
							<span>{i18n.t.forms.deleteSubmission}</span>
						</button>
					{/if}
				</div>

				<!-- Respondent Metadata Card -->
				{#if currentSubmission}
					<div
						class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
					>
						<div>
							<div class="text-slate-400 font-medium">{i18n.t.forms.respondent}</div>
							<div class="font-bold text-slate-900 dark:text-white mt-0.5">
								{currentSubmission.respondentName || (i18n.locale === 'id' ? 'Anonim' : 'Anonymous')}
							</div>
						</div>
						<div>
							<div class="text-slate-400 font-medium">Email</div>
							<div class="font-bold text-slate-900 dark:text-white mt-0.5">
								{currentSubmission.respondentEmail || '-'}
							</div>
						</div>
						<div>
							<div class="text-slate-400 font-medium">{i18n.t.forms.submissionTime}</div>
							<div class="font-bold text-slate-900 dark:text-white mt-0.5">
								{currentSubmission.submittedAt
									? new Date(currentSubmission.submittedAt).toLocaleString(i18n.locale === 'id' ? 'id-ID' : 'en-US')
									: '-'}
							</div>
						</div>
					</div>

					<!-- Question & Answer Sheet -->
					<div class="space-y-4">
						{#each data.form.parsedFields as field (field.id)}
							{@const ans = currentSubmission.parsedData[field.id]}
							<div
								class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2"
							>
								<div class="text-xs font-bold text-slate-500 uppercase tracking-wider">
									{field.label}
								</div>

								<div class="pt-1">
									{#if ans === undefined || ans === null || ans === ''}
										<span class="text-xs text-slate-400 italic">{i18n.t.forms.unanswered}</span>
									{:else if Array.isArray(ans)}
										<div class="flex flex-wrap gap-1.5">
											{#each ans as item}
												<span
													class="px-2.5 py-1 text-xs font-medium rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900/60"
												>
													{item}
												</span>
											{/each}
										</div>
									{:else if field.type === 'rating'}
										<div class="flex items-center gap-1.5">
											{#each Array(field.maxRating || 5) as _, i}
												<Star
													class="w-5 h-5 {Number(ans) >= i + 1
														? 'text-amber-500 fill-amber-400'
														: 'text-slate-200 dark:text-slate-700'}"
												/>
											{/each}
											<span class="text-xs font-bold text-amber-600 ml-2">
												{ans} / {field.maxRating || 5}
											</span>
										</div>
									{:else}
										<div class="text-sm font-medium text-slate-900 dark:text-white whitespace-pre-line">
											{ans}
										</div>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</main>
</div>

<!-- Confirm Delete Submission Modal -->
<ConfirmModal
	open={confirmDeleteOpen}
	title={i18n.t.forms.deleteSubmission}
	message={i18n.t.forms.deleteSubmissionConfirm}
	confirmText={i18n.t.common.delete}
	cancelText={i18n.t.common.cancel}
	isDestructive={true}
	onCancel={() => (confirmDeleteOpen = false)}
	onConfirm={async () => {
		if (!submissionToDeleteId) return;
		const body = new FormData();
		body.append('submissionId', submissionToDeleteId);

		const res = await fetch('?/deleteSubmission', {
			method: 'POST',
			body
		});
		const result = await res.json();
		if (result.type === 'success' || result.status === 200) {
			toast.success(i18n.locale === 'id' ? 'Tanggapan berhasil dihapus.' : 'Response deleted successfully.');
			window.location.reload();
		} else {
			toast.error(i18n.locale === 'id' ? 'Gagal menghapus tanggapan.' : 'Failed to delete response.');
		}
	}}
/>
