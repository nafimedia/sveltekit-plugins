<script lang="ts">
	import { Upload, X, Image as ImageIcon } from '@lucide/svelte';

	interface Props {
		id: string;
		name: string;
		label: string;
		helperText?: string;
		value?: string | null;
		accept?: string;
		maxHeightClass?: string;
	}

	let {
		id,
		name,
		label,
		helperText = 'Format PNG transparan disarankan',
		value = $bindable(null),
		accept = 'image/png,image/jpeg,image/webp,image/svg+xml',
		maxHeightClass = 'max-h-16'
	}: Props = $props();

	let fileInput: HTMLInputElement | undefined = $state();

	function handleFileSelect(e: Event) {
		const target = e.target as HTMLInputElement;
		if (target.files && target.files[0]) {
			const file = target.files[0];
			const reader = new FileReader();
			reader.onload = (event) => {
				if (event.target?.result) {
					value = event.target.result as string;
				}
			};
			reader.readAsDataURL(file);
		}
	}

	function handleRemove() {
		value = null;
		if (fileInput) {
			fileInput.value = '';
		}
	}
</script>

<div class="space-y-1.5">
	<label for={id} class="block text-xs font-medium text-slate-700 dark:text-slate-300">
		{label}
	</label>

	<!-- Hidden input to submit the data URL / URL in the POST form -->
	<input type="hidden" {name} value={value || ''} />

	{#if value}
		<div class="relative p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3">
			<div class="flex items-center gap-3 overflow-hidden">
				<div class="w-14 h-14 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
					<img src={value} alt="Preview" class="{maxHeightClass} object-contain" />
				</div>
				<div class="text-[11px] text-slate-600 dark:text-slate-400 truncate">
					<p class="font-medium text-slate-800 dark:text-slate-200">Gambar Terpasang</p>
					<p class="text-[10px] text-slate-400 truncate font-mono">Siap ditampilkan pada sertifikat</p>
				</div>
			</div>

			<button
				type="button"
				onclick={handleRemove}
				class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
				title="Hapus gambar"
			>
				<X class="w-4 h-4" />
			</button>
		</div>
	{:else}
		<div class="flex items-center gap-2">
			<input
				bind:this={fileInput}
				{id}
				type="file"
				{accept}
				onchange={handleFileSelect}
				class="hidden"
			/>
			<button
				type="button"
				onclick={() => fileInput?.click()}
				class="w-full py-2 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/30 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all flex items-center justify-center gap-2 cursor-pointer"
			>
				<Upload class="w-3.5 h-3.5" />
				<span>Pilih Berkas Gambar</span>
			</button>
		</div>
		<p class="text-[10px] text-slate-400 dark:text-slate-500">{helperText}</p>
	{/if}
</div>
