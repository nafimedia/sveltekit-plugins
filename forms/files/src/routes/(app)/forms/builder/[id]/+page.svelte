<script lang="ts">
	import { untrack } from 'svelte';
	import type { PageData } from './$types';
	import { toast } from '$lib/stores/toast.svelte';
	import { i18n } from '$lib/stores/i18n.svelte';
	import type { FormFieldDefinition, FormFieldType, FormSettings } from '$lib/server/services/form.service';
	import {
		ArrowLeft,
		Save,
		ExternalLink,
		Plus,
		Copy,
		Eye,
		Settings,
		Check,
		Type,
		LoaderCircle,
		ChartColumn
	} from '@lucide/svelte';
	import { generateFieldId } from '$lib/components/forms/builder/formBuilderUtils';
	import FormQuestionCard from '$lib/components/forms/builder/FormQuestionCard.svelte';
	import FormBuilderSettingsTab from '$lib/components/forms/builder/FormBuilderSettingsTab.svelte';
	import FormBuilderPreviewTab from '$lib/components/forms/builder/FormBuilderPreviewTab.svelte';

	let { data }: { data: PageData } = $props();

	// Reactive states initialized safely with untrack to prevent effect loops
	let formId = $state(untrack(() => data.form.id));
	let title = $state(untrack(() => data.form.title));
	let description = $state(untrack(() => data.form.description || ''));
	let slug = $state(untrack(() => data.form.slug));
	let status = $state<'draft' | 'published' | 'closed'>(untrack(() => data.form.status as any));
	let fields = $state<FormFieldDefinition[]>(
		untrack(() => JSON.parse(JSON.stringify(data.form.parsedFields || [])))
	);
	let settings = $state<FormSettings>(
		untrack(() => JSON.parse(JSON.stringify(data.form.parsedSettings || {})))
	);
	let focusedFieldId = $state<string | null>(untrack(() => fields[0]?.id || null));

	let activeTab = $state<'questions' | 'settings' | 'preview'>('questions');
	let isSaving = $state(false);

	function addField(type: FormFieldType = 'short_text') {
		const newId = generateFieldId();
		const defaultOptions =
			type === 'multiple_choice' || type === 'checkboxes' || type === 'dropdown'
				? [i18n.locale === 'id' ? 'Opsi 1' : 'Option 1', i18n.locale === 'id' ? 'Opsi 2' : 'Option 2', i18n.locale === 'id' ? 'Opsi 3' : 'Option 3']
				: undefined;

		const newField: FormFieldDefinition = {
			id: newId,
			type,
			label: type === 'email' ? 'Email' : (i18n.locale === 'id' ? 'Pertanyaan Baru' : 'New Question'),
			placeholder: type === 'short_text' ? (i18n.locale === 'id' ? 'Jawaban Anda' : 'Your answer') : '',
			required: false,
			options: defaultOptions,
			minRating: type === 'rating' ? 1 : undefined,
			maxRating: type === 'rating' ? 5 : undefined
		};

		fields = [...fields, newField];
		focusedFieldId = newId;
		toast.info(i18n.locale === 'id' ? 'Pertanyaan baru ditambahkan.' : 'New question added.');
	}

	function duplicateField(index: number) {
		const original = fields[index];
		const cloned: FormFieldDefinition = {
			...JSON.parse(JSON.stringify(original)),
			id: generateFieldId(),
			label: `${original.label} (${i18n.locale === 'id' ? 'Salinan' : 'Copy'})`
		};

		const next = [...fields];
		next.splice(index + 1, 0, cloned);
		fields = next;
		focusedFieldId = cloned.id;
		toast.info(i18n.locale === 'id' ? 'Pertanyaan disalin.' : 'Question duplicated.');
	}

	function deleteField(index: number) {
		if (fields.length <= 1) {
			toast.error(i18n.locale === 'id' ? 'Formulir harus memiliki minimal 1 pertanyaan.' : 'Form must have at least 1 question.');
			return;
		}
		const deleted = fields[index];
		fields = fields.filter((_, i) => i !== index);
		if (focusedFieldId === deleted.id) {
			focusedFieldId = fields[Math.max(0, index - 1)]?.id || null;
		}
		toast.info(i18n.locale === 'id' ? 'Pertanyaan dihapus.' : 'Question deleted.');
	}

	function moveField(index: number, direction: 'up' | 'down') {
		if (direction === 'up' && index === 0) return;
		if (direction === 'down' && index === fields.length - 1) return;

		const targetIndex = direction === 'up' ? index - 1 : index + 1;
		const next = [...fields];
		const temp = next[index];
		next[index] = next[targetIndex];
		next[targetIndex] = temp;
		fields = next;
	}

	async function saveForm(newStatus?: 'draft' | 'published' | 'closed') {
		if (!title.trim()) {
			toast.error(i18n.locale === 'id' ? 'Judul formulir tidak boleh kosong.' : 'Form title cannot be empty.');
			return;
		}

		isSaving = true;
		const targetStatus = newStatus || status;

		try {
			const body = new FormData();
			body.append('title', title.trim());
			body.append('description', description.trim());
			body.append('slug', slug.trim());
			body.append('status', targetStatus);
			body.append('fields', JSON.stringify(fields));
			body.append('settings', JSON.stringify(settings));

			const res = await fetch(`?/save`, {
				method: 'POST',
				body
			});

			const result = await res.json();

			if (result.type === 'success' || result.status === 200) {
				status = targetStatus;
				if (result.data?.form?.slug) {
					slug = result.data.form.slug;
				}
				toast.success(
					targetStatus === 'published'
						? (i18n.locale === 'id' ? 'Formulir berhasil diterbitkan!' : 'Form published successfully!')
						: (i18n.locale === 'id' ? 'Perubahan formulir berhasil disimpan.' : 'Form saved successfully.')
				);
			} else {
				const errMsg = result.data?.error || (i18n.locale === 'id' ? 'Gagal menyimpan formulir.' : 'Failed to save form.');
				toast.error(errMsg);
			}
		} catch (err: any) {
			toast.error(i18n.locale === 'id' ? 'Terjadi kesalahan jaringan saat menyimpan.' : 'Network error while saving.');
		} finally {
			isSaving = false;
		}
	}

	function copyPublicUrl() {
		const fullUrl = `${window.location.origin}/f/${slug}`;
		navigator.clipboard.writeText(fullUrl);
		toast.success(i18n.locale === 'id' ? 'Tautan formulir berhasil disalin ke clipboard!' : 'Public form link copied to clipboard!');
	}
</script>

<svelte:head>
	<title>{title ? `${title} - ${i18n.t.forms.builder}` : i18n.t.forms.builder}</title>
</svelte:head>

<div class="min-h-screen bg-slate-50 dark:bg-slate-950 pb-24 text-slate-800 dark:text-slate-100">
	<!-- Top Sticky Builder Bar -->
	<header
		class="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90"
	>
		<div class="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
			<!-- Left: Back & Title -->
			<div class="flex items-center gap-3 min-w-0">
				<a
					href="/forms"
					class="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
					title="Kembali ke Daftar Formulir"
				>
					<ArrowLeft class="w-5 h-5" />
				</a>
				<div class="min-w-0">
					<div class="flex items-center gap-2">
						<h1 class="text-base sm:text-lg font-bold truncate max-w-55 sm:max-w-md">
							{title || (i18n.locale === 'id' ? 'Formulir Tanpa Judul' : 'Untitled Form')}
						</h1>
						{#if status === 'published'}
							<span
								class="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
							>
								{i18n.t.forms.published}
							</span>
						{:else if status === 'closed'}
							<span
								class="px-2 py-0.5 text-xs font-semibold rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800"
							>
								{i18n.t.forms.closed}
							</span>
						{:else}
							<span
								class="px-2 py-0.5 text-xs font-semibold rounded-full bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
							>
								{i18n.t.forms.draft}
							</span>
						{/if}
					</div>
					<p class="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
						<span>/f/{slug}</span>
						<button
							type="button"
							onclick={copyPublicUrl}
							class="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 p-0.5 inline-flex items-center cursor-pointer"
							title={i18n.t.forms.copyLink}
						>
							<Copy class="w-3 h-3 ml-0.5" />
						</button>
					</p>
				</div>
			</div>

			<!-- Center: Tabs -->
			<div class="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
				<button
					type="button"
					onclick={() => (activeTab = 'questions')}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer {activeTab ===
					'questions'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
						: 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}"
				>
					<Type class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.questionsTab} ({fields.length})</span>
				</button>
				<button
					type="button"
					onclick={() => (activeTab = 'settings')}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer {activeTab ===
					'settings'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
						: 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}"
				>
					<Settings class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.settingsTab}</span>
				</button>
				<button
					type="button"
					onclick={() => (activeTab = 'preview')}
					class="px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer {activeTab ===
					'preview'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
						: 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}"
				>
					<Eye class="w-3.5 h-3.5" />
					<span>{i18n.t.forms.previewTab}</span>
				</button>
			</div>

			<!-- Right: Actions -->
			<div class="flex items-center gap-2">
				<a
					href="/forms/{formId}/responses"
					class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
				>
					<ChartColumn class="w-3.5 h-3.5 text-indigo-600" />
					<span>{i18n.t.forms.analyticsTab}</span>
				</a>

				<button
					type="button"
					disabled={isSaving}
					onclick={() => saveForm()}
					class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
				>
					{#if isSaving}
						<LoaderCircle class="w-3.5 h-3.5 animate-spin text-indigo-600" />
						<span>{i18n.t.forms.saving}</span>
					{:else}
						<Save class="w-3.5 h-3.5" />
						<span>{i18n.t.forms.saveDraft}</span>
					{/if}
				</button>

				{#if status !== 'published'}
					<button
						type="button"
						disabled={isSaving}
						onclick={() => saveForm('published')}
						class="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
					>
						<Check class="w-3.5 h-3.5" />
						<span>{i18n.t.forms.publish}</span>
					</button>
				{:else}
					<a
						href="/f/{slug}"
						target="_blank"
						class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
					>
						<ExternalLink class="w-3.5 h-3.5" />
						<span>{i18n.t.forms.openPublic}</span>
					</a>
				{/if}
			</div>
		</div>
	</header>

	<!-- Main Canvas Container -->
	<main class="max-w-3xl mx-auto px-4 sm:px-6 pt-6">
		<!-- TAB 1: QUESTIONS CANVAS -->
		{#if activeTab === 'questions'}
			<div class="space-y-4">
				<!-- Header Form Card (Top border accent) -->
				<div
					class="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm border-t-8 border-t-indigo-600 relative overflow-hidden"
				>
					<input
						type="text"
						bind:value={title}
						placeholder={i18n.t.forms.formTitle}
						aria-label={i18n.t.forms.formTitle}
						class="w-full text-2xl font-bold bg-transparent border-0 border-b border-transparent hover:border-slate-200 focus:border-indigo-600 focus:ring-0 px-0 py-1 transition-colors text-slate-900 dark:text-white"
					/>

					<textarea
						bind:value={description}
						rows="2"
						placeholder={i18n.t.forms.description}
						aria-label={i18n.t.forms.description}
						class="w-full mt-2 text-sm bg-transparent border-0 border-b border-transparent hover:border-slate-200 focus:border-indigo-600 focus:ring-0 px-0 py-1 text-slate-600 dark:text-slate-300 resize-none transition-colors"
					></textarea>
				</div>

				<!-- Questions List -->
				{#each fields as field, index (field.id)}
					<FormQuestionCard
						bind:field={fields[index]}
						{index}
						totalFields={fields.length}
						isFocused={focusedFieldId === field.id}
						onfocus={() => (focusedFieldId = field.id)}
						onduplicate={() => duplicateField(index)}
						ondelete={() => deleteField(index)}
						onmove={(dir) => moveField(index, dir)}
					/>
				{/each}

				<!-- Add Question Action Card -->
				<div
					class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3"
				>
					<div class="flex items-center gap-2">
						<button
							type="button"
							onclick={() => addField('short_text')}
							class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
						>
							<Plus class="w-4 h-4" />
							<span>{i18n.t.forms.addQuestion}</span>
						</button>
					</div>

					<!-- Quick Add Shortcuts -->
					<div class="flex items-center gap-1.5 overflow-x-auto py-1">
						<span class="text-xs text-slate-400 mr-1">{i18n.t.forms.quickAdd}</span>
						<button
							type="button"
							onclick={() => addField('multiple_choice')}
							class="px-2.5 py-1 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
						>
							+ {i18n.locale === 'id' ? 'Pilihan Ganda' : 'Multiple Choice'}
						</button>
						<button
							type="button"
							onclick={() => addField('rating')}
							class="px-2.5 py-1 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
						>
							+ {i18n.locale === 'id' ? 'Rating Bintang' : 'Rating Star'}
						</button>
						<button
							type="button"
							onclick={() => addField('email')}
							class="px-2.5 py-1 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
						>
							+ Email
						</button>
						<button
							type="button"
							onclick={() => addField('paragraph')}
							class="px-2.5 py-1 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
						>
							+ {i18n.locale === 'id' ? 'Paragraf' : 'Paragraph'}
						</button>
					</div>
				</div>
			</div>
		{/if}

		<!-- TAB 2: FORM SETTINGS -->
		{#if activeTab === 'settings'}
			<FormBuilderSettingsTab
				bind:status
				bind:slug
				bind:settings
			/>
		{/if}

		<!-- TAB 3: LIVE PREVIEW -->
		{#if activeTab === 'preview'}
			<FormBuilderPreviewTab
				{title}
				{description}
				{fields}
				{settings}
			/>
		{/if}
	</main>
</div>
