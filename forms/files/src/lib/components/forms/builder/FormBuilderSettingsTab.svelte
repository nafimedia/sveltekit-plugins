<script lang="ts">
	import { i18n } from '$lib/stores/i18n.svelte';
	import type { FormSettings } from '$lib/server/services/form.service';

	interface Props {
		status: 'draft' | 'published' | 'closed';
		slug: string;
		settings: FormSettings;
	}

	let {
		status = $bindable('draft'),
		slug = $bindable(''),
		settings = $bindable({})
	}: Props = $props();
</script>

<div class="space-y-5">
	<!-- Status & URL Card -->
	<div
		class="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
	>
		<h3 class="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
			{i18n.t.forms.statusAndUrl}
		</h3>

		<div>
			<div class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
				{i18n.t.forms.status}
			</div>
			<div class="grid grid-cols-3 gap-3">
				<label
					class="flex items-center gap-2 p-3 rounded-xl border cursor-pointer {status ===
					'draft'
						? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
						: 'border-slate-200 dark:border-slate-800'}"
				>
					<input
						type="radio"
						name="formStatus"
						value="draft"
						bind:group={status}
						class="text-indigo-600"
					/>
					<div>
						<div class="text-xs font-bold text-slate-800 dark:text-slate-200">{i18n.t.forms.draft}</div>
						<div class="text-[11px] text-slate-500">{i18n.locale === 'id' ? 'Hanya internal' : 'Internal only'}</div>
					</div>
				</label>

				<label
					class="flex items-center gap-2 p-3 rounded-xl border cursor-pointer {status ===
					'published'
						? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30'
						: 'border-slate-200 dark:border-slate-800'}"
				>
					<input
						type="radio"
						name="formStatus"
						value="published"
						bind:group={status}
						class="text-emerald-600"
					/>
					<div>
						<div class="text-xs font-bold text-slate-800 dark:text-slate-200">{i18n.t.forms.published}</div>
						<div class="text-[11px] text-slate-500">{i18n.locale === 'id' ? 'Menerima tanggapan' : 'Accepts responses'}</div>
					</div>
				</label>

				<label
					class="flex items-center gap-2 p-3 rounded-xl border cursor-pointer {status ===
					'closed'
						? 'border-rose-600 bg-rose-50/50 dark:bg-rose-950/30'
						: 'border-slate-200 dark:border-slate-800'}"
				>
					<input
						type="radio"
						name="formStatus"
						value="closed"
						bind:group={status}
						class="text-rose-600"
					/>
					<div>
						<div class="text-xs font-bold text-slate-800 dark:text-slate-200">{i18n.t.forms.closed}</div>
						<div class="text-[11px] text-slate-500">{i18n.locale === 'id' ? 'Kunci jawaban' : 'Locked'}</div>
					</div>
				</label>
			</div>
		</div>

		<div>
			<label for="form_slug_input" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
				{i18n.t.forms.formSlug}
			</label>
			<div class="flex items-center">
				<span
					class="px-3 py-2 text-xs bg-slate-100 dark:bg-slate-800 border border-r-0 border-slate-200 dark:border-slate-700 rounded-l-xl text-slate-500 select-none"
				>
					/f/
				</span>
				<input
					id="form_slug_input"
					type="text"
					bind:value={slug}
					placeholder={i18n.locale === 'id' ? 'slug-formulir' : 'form-slug'}
					class="flex-1 px-3 py-2 text-xs rounded-r-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
				/>
			</div>
		</div>
	</div>

	<!-- Post-Submission Settings -->
	<div
		class="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
	>
		<h3 class="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
			{i18n.t.forms.postSubmission}
		</h3>

		<div>
			<label for="submit_btn_text" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
				{i18n.t.forms.submitButtonText}
			</label>
			<input
				id="submit_btn_text"
				type="text"
				bind:value={settings.submitButtonText}
				placeholder={i18n.locale === 'id' ? 'Kirim Tanggapan' : 'Submit Response'}
				class="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
			/>
		</div>

		<div>
			<label for="confirm_msg" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
				{i18n.t.forms.confirmationMessage}
			</label>
			<textarea
				id="confirm_msg"
				rows="2"
				bind:value={settings.confirmationMessage}
				placeholder={i18n.locale === 'id' ? 'Terima kasih! Tanggapan Anda telah berhasil terekam.' : 'Thank you! Your response has been recorded.'}
				class="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
			></textarea>
		</div>

		<div>
			<label for="redirect_url" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
				{i18n.t.forms.redirectUrl}
			</label>
			<input
				id="redirect_url"
				type="url"
				bind:value={settings.redirectUrl}
				placeholder={i18n.locale === 'id' ? 'https://contoh.com/terima-kasih' : 'https://example.com/thank-you'}
				class="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
			/>
		</div>
	</div>

	<!-- Quota & Notifications Settings -->
	<div
		class="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
	>
		<h3 class="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
			{i18n.t.forms.limitsAndAlerts}
		</h3>

		<div>
			<label for="notify_email" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
				{i18n.t.forms.notifyEmail}
			</label>
			<input
				id="notify_email"
				type="email"
				bind:value={settings.notifyEmail}
				placeholder={i18n.locale === 'id' ? 'admin@perusahaan.com' : 'admin@company.com'}
				class="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
			/>
		</div>

		<div>
			<label for="max_responses" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
				{i18n.t.forms.maxResponses}
			</label>
			<input
				id="max_responses"
				type="number"
				min="1"
				bind:value={settings.maxResponses}
				placeholder={i18n.locale === 'id' ? 'Contoh: 100' : 'e.g. 100'}
				class="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
			/>
		</div>

		<div>
			<label for="closed_message" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
				{i18n.t.forms.closedMessage}
			</label>
			<input
				id="closed_message"
				type="text"
				bind:value={settings.closedMessage}
				placeholder={i18n.t.forms.formClosedNotice}
				class="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
			/>
		</div>
	</div>
</div>
