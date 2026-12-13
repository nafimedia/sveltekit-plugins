<script lang="ts">
	import {
		GripVertical,
		ChevronUp,
		ChevronDown,
		Copy,
		Trash,
		Plus,
		CircleDot,
		SquareCheck,
		Star,
		Calendar,
		Clock
	} from '@lucide/svelte';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import type { FormFieldDefinition, FormFieldType } from '$lib/server/services/form.service';
	import { FIELD_TYPE_OPTIONS, getFieldIcon } from './formBuilderUtils';

	interface Props {
		field: FormFieldDefinition;
		index: number;
		totalFields: number;
		isFocused: boolean;
		onfocus: () => void;
		onduplicate: () => void;
		ondelete: () => void;
		onmove: (direction: 'up' | 'down') => void;
	}

	let {
		field = $bindable(),
		index,
		totalFields,
		isFocused,
		onfocus,
		onduplicate,
		ondelete,
		onmove
	}: Props = $props();

	const Icon = $derived(getFieldIcon(field.type));

	function changeFieldType(newType: FormFieldType) {
		field.type = newType;

		if (
			(newType === 'multiple_choice' || newType === 'checkboxes' || newType === 'dropdown') &&
			(!field.options || field.options.length === 0)
		) {
			field.options = [
				i18n.locale === 'id' ? 'Opsi 1' : 'Option 1',
				i18n.locale === 'id' ? 'Opsi 2' : 'Option 2',
				i18n.locale === 'id' ? 'Opsi 3' : 'Option 3'
			];
		}

		if (newType === 'rating') {
			field.minRating = 1;
			field.maxRating = 5;
		}
	}

	function addOption() {
		if (!field.options) field.options = [];
		field.options.push(`${i18n.locale === 'id' ? 'Opsi' : 'Option'} ${field.options.length + 1}`);
	}

	function updateOption(optIndex: number, val: string) {
		if (field.options) {
			field.options[optIndex] = val;
		}
	}

	function removeOption(optIndex: number) {
		if (field.options && field.options.length > 1) {
			field.options.splice(optIndex, 1);
		} else {
			toast.error(i18n.t.forms.minOneOption);
		}
	}
</script>

<div
	role="button"
	tabindex="0"
	onclick={onfocus}
	onkeydown={(e) => {
		if (e.key === 'Enter' || e.key === ' ') onfocus();
	}}
	class="text-left w-full p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-200 {isFocused
		? 'border-indigo-500 ring-2 ring-indigo-500/10 shadow-md'
		: 'border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300'}"
>
	<!-- Top Row: Grip, Question Label & Type Select -->
	<div class="flex flex-col sm:flex-row items-start sm:items-center gap-3">
		<div class="flex items-center gap-2 w-full sm:w-auto text-slate-400">
			<GripVertical class="w-4 h-4 cursor-grab" />
			<span class="text-xs font-semibold text-slate-400">#{index + 1}</span>
		</div>

		<!-- Question Title Input -->
		<div class="flex-1 w-full">
			<input
				type="text"
				bind:value={field.label}
				placeholder={i18n.locale === 'id' ? 'Tuliskan pertanyaan di sini...' : 'Type question here...'}
				aria-label={`${i18n.t.forms.questionLabel} ${index + 1}`}
				class="w-full text-base font-semibold bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-colors"
			/>
		</div>

		<!-- Field Type Selector -->
		<div class="w-full sm:w-56">
			<div class="relative">
				<select
					value={field.type}
					aria-label={i18n.t.forms.questionType}
					onchange={(e) => changeFieldType(e.currentTarget.value as FormFieldType)}
					class="w-full pl-9 pr-8 py-2 text-xs font-medium rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-1 focus:ring-indigo-600 focus:border-indigo-600 cursor-pointer"
				>
					{#each FIELD_TYPE_OPTIONS as ft}
						<option value={ft.type}>{ft.label(i18n.locale)}</option>
					{/each}
				</select>
				<div class="absolute left-3 top-2.5 pointer-events-none text-slate-400">
					<Icon class="w-4 h-4 text-indigo-600" />
				</div>
			</div>
		</div>
	</div>

	<!-- Helper Text input -->
	{#if isFocused}
		<div class="mt-2.5">
			<input
				type="text"
				bind:value={field.description}
				placeholder={i18n.locale === 'id' ? 'Tambahkan keterangan bantuan / instruksi singkat (opsional)' : 'Helper instructions / note (optional)'}
				aria-label="Keterangan bantuan"
				class="w-full text-xs text-slate-500 dark:text-slate-400 bg-transparent border-0 border-b border-dashed border-slate-200 dark:border-slate-700 hover:border-slate-400 focus:border-indigo-600 focus:ring-0 px-1 py-1"
			/>
		</div>
	{:else if field.description}
		<p class="mt-1.5 text-xs text-slate-500 dark:text-slate-400 italic">
			{field.description}
		</p>
	{/if}

	<!-- Question Body Based on Type -->
	<div class="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
		{#if field.type === 'short_text'}
			<input
				type="text"
				bind:value={field.placeholder}
				placeholder={i18n.locale === 'id' ? 'Tulis placeholder contoh jawaban (opsional)...' : 'Answer placeholder example (optional)...'}
				class="w-full sm:w-2/3 px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-colors"
			/>
		{:else if field.type === 'paragraph'}
			<textarea
				disabled
				rows="2"
				placeholder={i18n.locale === 'id' ? 'Teks jawaban panjang / paragraf' : 'Long answer text / paragraph'}
				class="w-full px-3 py-2 text-sm rounded-lg bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-400 cursor-not-allowed resize-none"
			></textarea>
		{:else if field.type === 'multiple_choice'}
			<div class="space-y-2">
				{#each field.options || [] as opt, optIdx}
					<div class="flex items-center gap-2.5">
						<CircleDot class="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
						<input
							type="text"
							value={opt}
							aria-label={`${i18n.t.forms.options} ${optIdx + 1}`}
							oninput={(e) => updateOption(optIdx, e.currentTarget.value)}
							class="flex-1 px-2.5 py-1.5 text-sm bg-transparent border-b border-transparent hover:border-slate-200 focus:border-indigo-600 focus:ring-0 text-slate-800 dark:text-slate-200"
						/>
						{#if (field.options?.length || 0) > 1}
							<button
								type="button"
								onclick={() => removeOption(optIdx)}
								class="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
								title="Hapus opsi"
							>
								<Trash class="w-3.5 h-3.5" />
							</button>
						{/if}
					</div>
				{/each}
				<button
					type="button"
					onclick={addOption}
					class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 px-2 py-1 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
				>
					<Plus class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.addOption}</span>
				</button>
			</div>
		{:else if field.type === 'checkboxes'}
			<div class="space-y-2">
				{#each field.options || [] as opt, optIdx}
					<div class="flex items-center gap-2.5">
						<SquareCheck class="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
						<input
							type="text"
							value={opt}
							aria-label={`${i18n.t.forms.options} ${optIdx + 1}`}
							oninput={(e) => updateOption(optIdx, e.currentTarget.value)}
							class="flex-1 px-2.5 py-1.5 text-sm bg-transparent border-b border-transparent hover:border-slate-200 focus:border-indigo-600 focus:ring-0 text-slate-800 dark:text-slate-200"
						/>
						{#if (field.options?.length || 0) > 1}
							<button
								type="button"
								onclick={() => removeOption(optIdx)}
								class="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
								title="Hapus opsi"
							>
								<Trash class="w-3.5 h-3.5" />
							</button>
						{/if}
					</div>
				{/each}
				<button
					type="button"
					onclick={addOption}
					class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 px-2 py-1 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
				>
					<Plus class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.addOption}</span>
				</button>
			</div>
		{:else if field.type === 'dropdown'}
			<div class="space-y-2">
				{#each field.options || [] as opt, optIdx}
					<div class="flex items-center gap-2.5">
						<span class="text-xs font-semibold text-slate-400 w-4 text-center shrink-0"
							>{optIdx + 1}.</span
						>
						<input
							type="text"
							value={opt}
							aria-label={`${i18n.t.forms.options} ${optIdx + 1}`}
							oninput={(e) => updateOption(optIdx, e.currentTarget.value)}
							class="flex-1 px-2.5 py-1.5 text-sm bg-transparent border-b border-transparent hover:border-slate-200 focus:border-indigo-600 focus:ring-0 text-slate-800 dark:text-slate-200"
						/>
						{#if (field.options?.length || 0) > 1}
							<button
								type="button"
								onclick={() => removeOption(optIdx)}
								class="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
								title="Hapus opsi"
							>
								<Trash class="w-3.5 h-3.5" />
							</button>
						{/if}
					</div>
				{/each}
				<button
					type="button"
					onclick={addOption}
					class="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 px-2 py-1 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
				>
					<Plus class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.addOption}</span>
				</button>
			</div>
		{:else if field.type === 'rating'}
			<div class="flex items-center gap-3">
				<div class="flex items-center gap-1.5">
					{#each Array(field.maxRating || 5) as _, i}
						<div class="p-1 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-500">
							<Star class="w-5 h-5 fill-amber-400" />
						</div>
					{/each}
				</div>
				<div class="flex items-center gap-2 text-xs text-slate-500 ml-4">
					<span>Skala:</span>
					<select
						value={field.maxRating || 5}
						aria-label="Skala Penilaian"
						onchange={(e) => {
							field.maxRating = Number(e.currentTarget.value);
						}}
						class="text-xs py-1 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 cursor-pointer"
					>
						<option value={3}>1 s/d 3</option>
						<option value={5}>1 s/d 5 ({i18n.locale === 'id' ? 'Bintang' : 'Stars'})</option>
						<option value={7}>1 s/d 7</option>
						<option value={10}>1 s/d 10 ({i18n.locale === 'id' ? 'Skor' : 'Scale'})</option>
					</select>
				</div>
			</div>
		{:else if field.type === 'date'}
			<div class="flex items-center gap-2 text-sm text-slate-400">
				<Calendar class="w-4 h-4 text-slate-400" />
				<span>dd / mm / yyyy</span>
			</div>
		{:else if field.type === 'time'}
			<div class="flex items-center gap-2 text-sm text-slate-400">
				<Clock class="w-4 h-4 text-slate-400" />
				<span>-- : --</span>
			</div>
		{:else if field.type === 'number'}
			<input
				type="text"
				disabled
				placeholder={i18n.locale === 'id' ? 'Contoh: 10' : 'e.g. 10'}
				class="w-48 px-3 py-2 text-sm rounded-lg bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-400 cursor-not-allowed"
			/>
		{:else if field.type === 'email'}
			<input
				type="text"
				disabled
				placeholder={i18n.locale === 'id' ? 'nama@contoh.com' : 'name@example.com'}
				class="w-full sm:w-2/3 px-3 py-2 text-sm rounded-lg bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-400 cursor-not-allowed"
			/>
		{/if}
	</div>

	<!-- Card Footer Toolbar -->
	<div
		class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500"
	>
		<div class="flex items-center gap-1">
			<button
				type="button"
				disabled={index === 0}
				onclick={() => onmove('up')}
				class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
				title="Pindah ke Atas"
			>
				<ChevronUp class="w-4 h-4" />
			</button>
			<button
				type="button"
				disabled={index === totalFields - 1}
				onclick={() => onmove('down')}
				class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
				title="Pindah ke Bawah"
			>
				<ChevronDown class="w-4 h-4" />
			</button>
			<span class="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1"></span>
			<button
				type="button"
				onclick={onduplicate}
				class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-indigo-600 cursor-pointer"
				title={i18n.t.forms.duplicateQuestion}
			>
				<Copy class="w-4 h-4" />
			</button>
			<button
				type="button"
				onclick={ondelete}
				class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-rose-600 cursor-pointer"
				title={i18n.t.forms.deleteQuestion}
			>
				<Trash class="w-4 h-4" />
			</button>
		</div>

		<!-- Required Switch -->
		<label class="flex items-center gap-2 cursor-pointer select-none">
			<span class="font-medium text-slate-700 dark:text-slate-300">{i18n.t.forms.required}</span>
			<input
				type="checkbox"
				bind:checked={field.required}
				class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
			/>
		</label>
	</div>
</div>
