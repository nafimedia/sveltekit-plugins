<script lang="ts">
	import { Info, Check, Star } from '@lucide/svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import type { FormFieldDefinition, FormSettings } from '$lib/server/services/form.service';

	interface Props {
		title: string;
		description: string;
		fields: FormFieldDefinition[];
		settings: FormSettings;
	}

	let { title, description, fields = [], settings = {} }: Props = $props();

	let previewAnswers = $state<Record<string, any>>({});
	let previewSubmitted = $state(false);
</script>

<div class="space-y-4">
	<div
		class="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 flex items-center justify-between text-xs text-indigo-800 dark:text-indigo-300"
	>
		<div class="flex items-center gap-2">
			<Info class="w-4 h-4 text-indigo-600 shrink-0" />
			<span>{i18n.t.forms.interactivePreviewNote}</span>
		</div>
		{#if previewSubmitted}
			<button
				type="button"
				onclick={() => {
					previewSubmitted = false;
					previewAnswers = {};
				}}
				class="underline font-semibold cursor-pointer"
			>
				{i18n.t.forms.resetPreview}
			</button>
		{/if}
	</div>

	{#if previewSubmitted}
		<div
			class="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3"
		>
			<div
				class="w-12 h-12 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center"
			>
				<Check class="w-6 h-6" />
			</div>
			<h3 class="text-lg font-bold text-slate-900 dark:text-white">
				{settings.confirmationMessage || (i18n.locale === 'id' ? 'Terima kasih! Tanggapan Anda telah berhasil terekam.' : 'Thank you! Your response has been recorded.')}
			</h3>
			<p class="text-xs text-slate-500">
				({i18n.locale === 'id' ? 'Ini adalah simulasi tampilan sukses setelah pengunjung mengirim formulir' : 'This is a simulation of the post-submission confirmation screen'})
			</p>
		</div>
	{:else}
		<div
			class="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm border-t-8 border-t-indigo-600 space-y-2"
		>
			<h2 class="text-2xl font-bold text-slate-900 dark:text-white">
				{title || (i18n.locale === 'id' ? 'Formulir Tanpa Judul' : 'Untitled Form')}
			</h2>
			{#if description}
				<p class="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">
					{description}
				</p>
			{/if}
			<p class="text-xs text-rose-500 pt-2">* {i18n.t.forms.requiredNotice}</p>
		</div>

		<div class="space-y-4">
			{#each fields as field (field.id)}
				<div
					class="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
				>
					<div class="space-y-1">
						<label
							for={`prev_${field.id}`}
							class="block text-sm font-semibold text-slate-900 dark:text-white"
						>
							{field.label}
							{#if field.required}
								<span class="text-rose-500">*</span>
							{/if}
						</label>
						{#if field.description}
							<p class="text-xs text-slate-500 dark:text-slate-400">{field.description}</p>
						{/if}
					</div>

					<!-- Input based on type -->
					<div>
						{#if field.type === 'short_text'}
							<input
								id={`prev_${field.id}`}
								type="text"
								bind:value={previewAnswers[field.id]}
								placeholder={field.placeholder || (i18n.locale === 'id' ? 'Ketikkan jawaban Anda' : 'Your answer')}
								class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
							/>
						{:else if field.type === 'paragraph'}
							<textarea
								id={`prev_${field.id}`}
								rows="3"
								bind:value={previewAnswers[field.id]}
								placeholder={i18n.locale === 'id' ? 'Ketikkan uraian jawaban...' : 'Your detailed answer...'}
								class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
							></textarea>
						{:else if field.type === 'email'}
							<input
								id={`prev_${field.id}`}
								type="email"
								bind:value={previewAnswers[field.id]}
								placeholder={i18n.locale === 'id' ? 'nama@contoh.com' : 'name@example.com'}
								class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
							/>
						{:else if field.type === 'number'}
							<input
								id={`prev_${field.id}`}
								type="number"
								bind:value={previewAnswers[field.id]}
								placeholder={i18n.locale === 'id' ? 'Contoh: 10' : 'e.g. 10'}
								class="w-full sm:w-48 px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
							/>
						{:else if field.type === 'multiple_choice'}
							<div class="space-y-2">
								{#each field.options || [] as opt}
									<label
										class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
									>
										<input
											type="radio"
											name={`prev_${field.id}`}
											value={opt}
											bind:group={previewAnswers[field.id]}
											class="text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
										/>
										<span class="text-sm text-slate-800 dark:text-slate-200">{opt}</span>
									</label>
								{/each}
							</div>
						{:else if field.type === 'checkboxes'}
							<div class="space-y-2">
								{#each field.options || [] as opt}
									{@const currentArr = (previewAnswers[field.id] as string[]) || []}
									<label
										class="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
									>
										<input
											type="checkbox"
											checked={currentArr.includes(opt)}
											onchange={(e) => {
												const checked = e.currentTarget.checked;
												let arr = [...currentArr];
												if (checked && !arr.includes(opt)) arr.push(opt);
												if (!checked && arr.includes(opt))
													arr = arr.filter((x) => x !== opt);
												previewAnswers[field.id] = arr;
											}}
											class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
										/>
										<span class="text-sm text-slate-800 dark:text-slate-200">{opt}</span>
									</label>
								{/each}
							</div>
						{:else if field.type === 'dropdown'}
							<select
								id={`prev_${field.id}`}
								bind:value={previewAnswers[field.id]}
								class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 cursor-pointer"
							>
								<option value="">{i18n.locale === 'id' ? '-- Pilih salah satu opsi --' : '-- Select an option --'}</option>
								{#each field.options || [] as opt}
									<option value={opt}>{opt}</option>
								{/each}
							</select>
						{:else if field.type === 'rating'}
							<div class="flex items-center gap-2">
								{#each Array(field.maxRating || 5) as _, i}
									{@const r = i + 1}
									{@const isSelected = (previewAnswers[field.id] || 0) >= r}
									<button
										type="button"
										onclick={() => (previewAnswers[field.id] = r)}
										class="p-2 rounded-xl transition-all hover:scale-110 cursor-pointer {isSelected
											? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
											: 'text-slate-300 dark:text-slate-700 hover:text-amber-400'}"
									>
										<Star class="w-6 h-6 {isSelected ? 'fill-amber-400' : ''}" />
									</button>
								{/each}
								{#if previewAnswers[field.id]}
									<span class="text-xs font-bold text-amber-600 ml-2"
										>{previewAnswers[field.id]} / {field.maxRating || 5}</span
									>
								{/if}
							</div>
						{:else if field.type === 'date'}
							<input
								id={`prev_${field.id}`}
								type="date"
								bind:value={previewAnswers[field.id]}
								class="w-full sm:w-60 px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
							/>
						{:else if field.type === 'time'}
							<input
								id={`prev_${field.id}`}
								type="time"
								bind:value={previewAnswers[field.id]}
								class="w-full sm:w-48 px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
							/>
						{/if}
					</div>
				</div>
			{/each}

			<div class="pt-2">
				<button
					type="button"
					onclick={() => (previewSubmitted = true)}
					class="px-6 py-2.5 text-sm font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
				>
					{settings.submitButtonText || (i18n.locale === 'id' ? 'Kirim Tanggapan' : 'Submit Response')}
				</button>
			</div>
		</div>
	{/if}
</div>
