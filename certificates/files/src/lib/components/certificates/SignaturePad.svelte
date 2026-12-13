<script lang="ts">
	import { PenLine, Upload, RotateCcw, X, Check } from '@lucide/svelte';

	interface Props {
		id: string;
		name: string;
		label: string;
		value?: string | null;
	}

	let {
		id,
		name,
		label,
		value = $bindable(null)
	}: Props = $props();

	let mode = $state<'draw' | 'upload'>('draw');
	let canvasElement: HTMLCanvasElement | undefined = $state();
	let isDrawing = $state(false);
	let hasDrawn = $state(false);
	let fileInput: HTMLInputElement | undefined = $state();

	function getCoordinates(e: MouseEvent | TouchEvent): { x: number; y: number } | null {
		if (!canvasElement) return null;
		const rect = canvasElement.getBoundingClientRect();
		const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
		const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
		return {
			x: clientX - rect.left,
			y: clientY - rect.top
		};
	}

	function startDrawing(e: MouseEvent | TouchEvent) {
		e.preventDefault();
		const coords = getCoordinates(e);
		if (!coords || !canvasElement) return;

		const ctx = canvasElement.getContext('2d');
		if (!ctx) return;

		isDrawing = true;
		hasDrawn = true;
		ctx.beginPath();
		ctx.moveTo(coords.x, coords.y);
	}

	function draw(e: MouseEvent | TouchEvent) {
		if (!isDrawing || !canvasElement) return;
		e.preventDefault();

		const coords = getCoordinates(e);
		if (!coords) return;

		const ctx = canvasElement.getContext('2d');
		if (!ctx) return;

		ctx.lineWidth = 2.5;
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		ctx.strokeStyle = '#0f172a'; // Navy-dark slate stroke

		ctx.lineTo(coords.x, coords.y);
		ctx.stroke();
	}

	function stopDrawing() {
		if (!isDrawing || !canvasElement) return;
		isDrawing = false;
		saveCanvasData();
	}

	function clearCanvas() {
		if (!canvasElement) return;
		const ctx = canvasElement.getContext('2d');
		if (!ctx) return;
		ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);
		hasDrawn = false;
		value = null;
	}

	function saveCanvasData() {
		if (!canvasElement) return;
		value = canvasElement.toDataURL('image/png');
	}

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
		if (canvasElement) {
			clearCanvas();
		}
		if (fileInput) {
			fileInput.value = '';
		}
	}
</script>

<div class="space-y-1.5">
	<div class="flex items-center justify-between">
		<label for={id} class="block text-xs font-medium text-slate-700 dark:text-slate-300">
			{label}
		</label>
		{#if !value}
			<!-- Switcher between Draw & Upload -->
			<div class="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-md border border-slate-200 dark:border-slate-700">
				<button
					type="button"
					onclick={() => (mode = 'draw')}
					class="px-2 py-0.5 text-[10px] font-medium rounded flex items-center gap-1 transition-colors {mode === 'draw'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs font-semibold'
						: 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}"
				>
					<PenLine class="w-2.5 h-2.5" />
					<span>Gores Kanvas</span>
				</button>
				<button
					type="button"
					onclick={() => (mode = 'upload')}
					class="px-2 py-0.5 text-[10px] font-medium rounded flex items-center gap-1 transition-colors {mode === 'upload'
						? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs font-semibold'
						: 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}"
				>
					<Upload class="w-2.5 h-2.5" />
					<span>Upload PNG</span>
				</button>
			</div>
		{/if}
	</div>

	<!-- Hidden input to submit the base64 / URL value in form -->
	<input type="hidden" {name} value={value || ''} />

	{#if value}
		<!-- Thumbnail preview of active signature -->
		<div class="relative p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3">
			<div class="flex items-center gap-3 overflow-hidden">
				<div class="w-24 h-12 rounded-lg bg-white p-1 border border-slate-200 flex items-center justify-center shrink-0 shadow-2xs">
					<img src={value} alt="Tanda Tangan" class="max-h-10 object-contain" />
				</div>
				<div class="text-[11px] text-slate-600 dark:text-slate-400">
					<p class="font-medium text-slate-900 dark:text-white flex items-center gap-1">
						<Check class="w-3 h-3 text-emerald-500" />
						<span>Tanda Tangan Terpasang</span>
					</p>
					<p class="text-[10px] text-slate-400">Siap dicetak pada dokumen</p>
				</div>
			</div>

			<button
				type="button"
				onclick={handleRemove}
				class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
				title="Ulangi / Ganti Tanda Tangan"
			>
				<X class="w-4 h-4" />
			</button>
		</div>
	{:else if mode === 'draw'}
		<!-- HTML5 Canvas Signature Pad -->
		<div class="space-y-1">
			<div class="relative border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 rounded-xl bg-white dark:bg-slate-950 overflow-hidden touch-none transition-colors">
				<canvas
					bind:this={canvasElement}
					width={420}
					height={110}
					onmousedown={startDrawing}
					onmousemove={draw}
					onmouseup={stopDrawing}
					onmouseleave={stopDrawing}
					ontouchstart={startDrawing}
					ontouchmove={draw}
					ontouchend={stopDrawing}
					class="w-full h-24 cursor-crosshair block"
				></canvas>

				{#if !hasDrawn}
					<div class="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 text-xs italic select-none">
						<span>Bubuhkan tanda tangan di area ini...</span>
					</div>
				{/if}
			</div>

			<div class="flex items-center justify-between text-[10px] text-slate-400 px-1">
				<span>Sentuh / geser mouse untuk menandatangani</span>
				{#if hasDrawn}
					<button
						type="button"
						onclick={clearCanvas}
						class="text-rose-500 hover:text-rose-600 font-medium flex items-center gap-1 cursor-pointer"
					>
						<RotateCcw class="w-2.5 h-2.5" />
						<span>Hapus & Ulangi</span>
					</button>
				{/if}
			</div>
		</div>
	{:else}
		<!-- File Upload Input -->
		<div class="flex items-center gap-2">
			<input
				bind:this={fileInput}
				{id}
				type="file"
				accept="image/png,image/webp,image/svg+xml"
				onchange={handleFileSelect}
				class="hidden"
			/>
			<button
				type="button"
				onclick={() => fileInput?.click()}
				class="w-full py-2.5 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 bg-slate-50/50 dark:bg-slate-900/50 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all flex items-center justify-center gap-2 cursor-pointer"
			>
				<Upload class="w-3.5 h-3.5" />
				<span>Pilih Berkas Scan Tanda Tangan (PNG Transparan)</span>
			</button>
		</div>
	{/if}
</div>
