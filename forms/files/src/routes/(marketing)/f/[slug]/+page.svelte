<script lang="ts">
	import type { PageData, ActionData } from './$types';
	import { enhance } from '$app/forms';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import {
		CircleCheck,
		CircleAlert,
		Star,
		LoaderCircle,
		Send,
		RotateCcw,
		Info
	} from '@lucide/svelte';

	let { data, form: actionResult }: { data: PageData; form: ActionData } = $props();

	let isSubmitting = $state(false);
	let ratingValues = $state<Record<string, number>>({});
	let submittedSuccess = $state(false);

	$effect(() => {
		if (actionResult?.success) {
			submittedSuccess = true;
		}
		if (actionResult?.error) {
			toast.error(actionResult.error);
		}
	});

	function resetForm() {
		submittedSuccess = false;
		ratingValues = {};
	}
</script>

<svelte:head>
	<title>{data.form.title}</title>
	<meta
		name="description"
		content={data.form.description || `Formulir online: ${data.form.title}`}
	/>
</svelte:head>

<div class="py-10 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto min-h-[70vh]">
	{#if submittedSuccess}
		<!-- Submission Success State -->
		<div
			class="p-8 sm:p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-center space-y-4 border-t-8 border-t-emerald-600"
		>
			<div
				class="w-16 h-16 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center"
			>
				<CircleCheck class="w-8 h-8" />
			</div>

			<h2 class="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
				{i18n.t.forms.submissionSuccess}
			</h2>

			<p class="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto whitespace-pre-line">
				{actionResult?.confirmationMessage ||
					data.form.parsedSettings.confirmationMessage ||
					(i18n.locale === 'id' ? 'Terima kasih! Tanggapan Anda telah berhasil terekam di sistem kami.' : 'Thank you! Your response has been recorded.')}
			</p>

			<div class="pt-4">
				<button
					type="button"
					onclick={resetForm}
					class="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
				>
					<RotateCcw class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.submitAnother}</span>
				</button>
			</div>
		</div>
	{:else if data.form.status === 'closed'}
		<!-- Closed State -->
		<div
			class="p-8 sm:p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-center space-y-4 border-t-8 border-t-rose-600"
		>
			<div
				class="w-16 h-16 mx-auto rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center"
			>
				<CircleAlert class="w-8 h-8" />
			</div>

			<h2 class="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
				{data.form.title}
			</h2>

			<p class="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
				{data.form.parsedSettings.closedMessage || i18n.t.forms.formClosedNotice}
			</p>
		</div>
	{:else}
		<!-- Main Public Form Container -->
		<div class="space-y-6">
			<!-- Header Card with accent line -->
			<div
				class="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm border-t-8 border-t-indigo-600 space-y-3"
			>
				<h1 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
					{data.form.title}
				</h1>

				{#if data.form.description}
					<p class="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
						{data.form.description}
					</p>
				{/if}

				{#if data.form.status === 'draft'}
					{#if data.isWorkspaceUser}
						<div
							class="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2.5"
						>
							<Info class="w-4 h-4 text-amber-600 shrink-0" />
							<span>{i18n.locale === 'id' ? 'Mode Pratinjau Pengelola: Formulir ini masih berstatus Draf. Karena Anda terautentikasi, pengiriman diizinkan untuk uji coba.' : 'Manager Preview Mode: This form is currently Draft. Since you are authenticated, submissions are allowed for testing.'}</span>
						</div>
					{:else}
						<div
							class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2.5"
						>
							<CircleAlert class="w-4 h-4 text-rose-600 shrink-0" />
							<span>{i18n.t.forms.formDraftNotice}</span>
						</div>
					{/if}
				{/if}

				<div class="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-rose-500 font-medium">
					* {i18n.t.forms.requiredNotice}
				</div>
			</div>

			<!-- Form Inputs -->
			<form
				method="POST"
				use:enhance={() => {
					isSubmitting = true;
					return async ({ update }) => {
						isSubmitting = false;
						await update();
					};
				}}
				class="space-y-5"
			>
				<!-- Anti-bot honeypot trap -->
				<input
					type="text"
					name="hp_security_check"
					tabindex="-1"
					autocomplete="off"
					class="hidden"
					style="display:none !important;"
				/>

				<!-- Question Cards -->
				{#each data.form.parsedFields as field (field.id)}
					<div
						class="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/10 transition-all"
					>
						<div>
							<label
								for={field.id}
								class="block text-sm sm:text-base font-bold text-slate-900 dark:text-white"
							>
								{field.label}
								{#if field.required}
									<span class="text-rose-500 ml-0.5">*</span>
								{/if}
							</label>
							{#if field.description}
								<p class="text-xs text-slate-500 dark:text-slate-400 mt-1">{field.description}</p>
							{/if}
						</div>

						<div class="pt-1">
							<!-- Short Text -->
							{#if field.type === 'short_text'}
								<input
									id={field.id}
									name={field.id}
									type="text"
									required={field.required}
									placeholder={field.placeholder || (i18n.locale === 'id' ? 'Ketikkan jawaban Anda di sini...' : 'Your answer...')}
									class="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-colors"
								/>
							{:else if field.type === 'paragraph'}
								<textarea
									id={field.id}
									name={field.id}
									rows="3"
									required={field.required}
									placeholder={field.placeholder || (i18n.locale === 'id' ? 'Ketikkan uraian jawaban Anda...' : 'Your detailed answer...')}
									class="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-colors"
								></textarea>
							{:else if field.type === 'email'}
								<input
									id={field.id}
									name={field.id}
									type="email"
									required={field.required}
									placeholder={field.placeholder || (i18n.locale === 'id' ? 'nama@contoh.com' : 'name@example.com')}
									class="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-colors"
								/>
							{:else if field.type === 'number'}
								<input
									id={field.id}
									name={field.id}
									type="number"
									required={field.required}
									placeholder={i18n.locale === 'id' ? 'Contoh: 10' : 'e.g. 10'}
									class="w-full sm:w-60 px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-colors"
								/>
							{:else if field.type === 'multiple_choice'}
								<div class="space-y-2">
									{#each field.options || [] as opt}
										<label
											class="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all"
										>
											<input
												type="radio"
												name={field.id}
												value={opt}
												required={field.required}
												class="text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
											/>
											<span class="text-sm font-medium text-slate-800 dark:text-slate-200"
												>{opt}</span
											>
										</label>
									{/each}
								</div>
							{:else if field.type === 'checkboxes'}
								<div class="space-y-2">
									{#each field.options || [] as opt}
										<label
											class="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all"
										>
											<input
												type="checkbox"
												name={field.id}
												value={opt}
												class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
											/>
											<span class="text-sm font-medium text-slate-800 dark:text-slate-200"
												>{opt}</span
											>
										</label>
									{/each}
								</div>
							{:else if field.type === 'dropdown'}
								<select
									id={field.id}
									name={field.id}
									required={field.required}
									class="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-colors cursor-pointer"
								>
									<option value="">{i18n.locale === 'id' ? '-- Pilih salah satu jawaban --' : '-- Select an option --'}</option>
									{#each field.options || [] as opt}
										<option value={opt}>{opt}</option>
									{/each}
								</select>
							{:else if field.type === 'rating'}
								<!-- Hidden input without required attribute to prevent non-focusable crash -->
								<input
									type="hidden"
									name={field.id}
									value={ratingValues[field.id] || ''}
								/>
								<div class="flex items-center gap-2">
									{#each Array(field.maxRating || 5) as _, i}
										{@const r = i + 1}
										{@const isSelected = (ratingValues[field.id] || 0) >= r}
										<button
											type="button"
											onclick={() => (ratingValues[field.id] = r)}
											class="p-2.5 rounded-xl transition-all hover:scale-110 cursor-pointer {isSelected
												? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
												: 'text-slate-300 dark:text-slate-700 hover:text-amber-400'}"
											title={`${i18n.locale === 'id' ? 'Nilai' : 'Rate'} ${r}`}
										>
											<Star class="w-7 h-7 {isSelected ? 'fill-amber-400' : ''}" />
										</button>
									{/each}
									{#if ratingValues[field.id]}
										<span class="text-xs font-bold text-amber-600 ml-2"
											>{ratingValues[field.id]} / {field.maxRating || 5}</span
										>
									{/if}
								</div>
							{:else if field.type === 'date'}
								<input
									id={field.id}
									name={field.id}
									type="date"
									required={field.required}
									class="w-full sm:w-60 px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-colors"
								/>
							{:else if field.type === 'time'}
								<input
									id={field.id}
									name={field.id}
									type="time"
									required={field.required}
									class="w-full sm:w-48 px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-colors"
								/>
							{/if}
						</div>
					</div>
				{/each}

				<!-- Submit Button Row -->
				<div class="pt-4 flex items-center justify-between">
					<button
						type="submit"
						disabled={isSubmitting || (data.form.status === 'draft' && !data.isWorkspaceUser)}
						class="inline-flex items-center gap-2 px-7 py-3 text-sm font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{#if isSubmitting}
							<LoaderCircle class="w-4 h-4 animate-spin" />
							<span>{i18n.t.forms.submitting}</span>
						{:else}
							<Send class="w-4 h-4" />
							<span>{data.form.parsedSettings.submitButtonText || (i18n.locale === 'id' ? 'Kirim Tanggapan' : 'Submit Response')}</span>
						{/if}
					</button>

					<button
						type="reset"
						onclick={() => (ratingValues = {})}
						class="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
					>
						{i18n.t.forms.clearForm}
					</button>
				</div>
			</form>
		</div>
	{/if}
</div>
