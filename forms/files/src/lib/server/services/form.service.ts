import { db, customForms, formSubmissions, users, type CustomForm, type FormSubmission } from '$lib/server/db';
import { eq, and, desc, or, like, sql } from 'drizzle-orm';
import { logActivity } from '$lib/server/logger';
import { sendEmail } from '$lib/server/email';
import { queue } from '$lib/server/queue';
import { sanitizeCsvCell } from '$lib/server/utils/security';
import type { RequestEvent } from '@sveltejs/kit';
import crypto from 'crypto';

export type FormFieldType =
	| 'short_text'
	| 'paragraph'
	| 'multiple_choice'
	| 'checkboxes'
	| 'dropdown'
	| 'rating'
	| 'date'
	| 'time'
	| 'number'
	| 'email';

export interface FormFieldDefinition {
	id: string;
	type: FormFieldType;
	label: string;
	description?: string;
	placeholder?: string;
	required: boolean;
	options?: string[];
	minRating?: number;
	maxRating?: number;
}

export interface FormSettings {
	submitButtonText?: string;
	confirmationMessage?: string;
	redirectUrl?: string;
	requireEmail?: boolean;
	notifyEmail?: string;
	maxResponses?: number;
	closedMessage?: string;
}

export interface CreateFormInput {
	title: string;
	slug?: string;
	description?: string;
	fields?: FormFieldDefinition[];
	settings?: FormSettings;
	status?: 'draft' | 'published' | 'closed';
}

export interface UpdateFormInput {
	title?: string;
	slug?: string;
	description?: string;
	fields?: FormFieldDefinition[];
	settings?: FormSettings;
	status?: 'draft' | 'published' | 'closed';
}

export interface FormFilters {
	page?: number;
	limit?: number;
	status?: string;
	search?: string;
}

export const formService = {
	/**
	 * Generate URL-friendly unique slug for a form within a tenant
	 */
	async generateUniqueSlug(tenantId: string, title: string, currentId?: string): Promise<string> {
		let base = title
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9\s-]/g, '')
			.replace(/\s+/g, '-')
			.replace(/-+/g, '-')
			.slice(0, 80);

		if (!base) base = 'formulir';

		let slug = base;
		let counter = 1;

		while (true) {
			const existing = await db
				.select({ id: customForms.id })
				.from(customForms)
				.where(and(eq(customForms.tenantId, tenantId), eq(customForms.slug, slug)));

			if (existing.length === 0 || (currentId && existing[0].id === currentId)) {
				return slug;
			}

			counter++;
			slug = `${base}-${counter}`;
		}
	},

	/**
	 * List forms for a tenant with pagination & overview stats
	 */
	async listForms(tenantId: string, filters: FormFilters = {}) {
		const page = Math.max(1, filters.page || 1);
		const limit = Math.max(1, Math.min(100, filters.limit || 15));
		const offset = (page - 1) * limit;

		const conditions = [eq(customForms.tenantId, tenantId)];

		if (filters.status && filters.status !== 'all') {
			conditions.push(eq(customForms.status, filters.status as any));
		}

		if (filters.search && filters.search.trim()) {
			const s = `%${filters.search.trim()}%`;
			conditions.push(or(like(customForms.title, s), like(customForms.description, s), like(customForms.slug, s))!);
		}

		const whereClause = and(...conditions);

		const [items, totalRes, statsRes] = await Promise.all([
			db
				.select({
					id: customForms.id,
					tenantId: customForms.tenantId,
					authorId: customForms.authorId,
					title: customForms.title,
					slug: customForms.slug,
					description: customForms.description,
					status: customForms.status,
					responseCount: customForms.responseCount,
					createdAt: customForms.createdAt,
					updatedAt: customForms.updatedAt,
					authorName: users.name
				})
				.from(customForms)
				.leftJoin(users, eq(customForms.authorId, users.id))
				.where(whereClause)
				.orderBy(desc(customForms.updatedAt))
				.limit(limit)
				.offset(offset),
			db.select({ count: sql<number>`count(*)` }).from(customForms).where(whereClause),
			db
				.select({
					status: customForms.status,
					count: sql<number>`count(*)`,
					totalResponses: sql<number>`coalesce(sum(response_count), 0)`
				})
				.from(customForms)
				.where(eq(customForms.tenantId, tenantId))
				.groupBy(customForms.status)
		]);

		const total = Number(totalRes[0]?.count || 0);
		const totalPages = Math.ceil(total / limit) || 1;

		const stats = {
			total: 0,
			draft: 0,
			published: 0,
			closed: 0,
			totalResponses: 0
		};

		for (const row of statsRes) {
			const cnt = Number(row.count);
			stats.total += cnt;
			stats.totalResponses += Number(row.totalResponses || 0);
			if (row.status === 'draft') stats.draft = cnt;
			if (row.status === 'published') stats.published = cnt;
			if (row.status === 'closed') stats.closed = cnt;
		}

		return {
			items,
			total,
			totalPages,
			page,
			limit,
			stats
		};
	},

	/**
	 * Get form by ID with parsed fields and settings
	 */
	async getFormById(tenantId: string, id: string): Promise<(CustomForm & { parsedFields: FormFieldDefinition[]; parsedSettings: FormSettings }) | null> {
		const [form] = await db
			.select()
			.from(customForms)
			.where(and(eq(customForms.id, id), eq(customForms.tenantId, tenantId)));

		if (!form) return null;

		let parsedFields: FormFieldDefinition[] = [];
		try {
			parsedFields = JSON.parse(form.fields || '[]');
		} catch {
			parsedFields = [];
		}

		let parsedSettings: FormSettings = {};
		try {
			parsedSettings = JSON.parse(form.settings || '{}');
		} catch {
			parsedSettings = {};
		}

		return {
			...form,
			parsedFields,
			parsedSettings
		};
	},

	/**
	 * Get public form by Slug for responders
	 */
	async getFormBySlug(tenantId: string, slug: string): Promise<(CustomForm & { parsedFields: FormFieldDefinition[]; parsedSettings: FormSettings }) | null> {
		const [form] = await db
			.select()
			.from(customForms)
			.where(and(eq(customForms.tenantId, tenantId), eq(customForms.slug, slug)));

		if (!form) return null;

		let parsedFields: FormFieldDefinition[] = [];
		try {
			parsedFields = JSON.parse(form.fields || '[]');
		} catch {
			parsedFields = [];
		}

		let parsedSettings: FormSettings = {};
		try {
			parsedSettings = JSON.parse(form.settings || '{}');
		} catch {
			parsedSettings = {};
		}

		return {
			...form,
			parsedFields,
			parsedSettings
		};
	},

	/**
	 * Create a new custom form
	 */
	async createForm(
		tenantId: string,
		authorId: string | null,
		data: CreateFormInput,
		event?: RequestEvent
	): Promise<CustomForm> {
		if (!data.title?.trim()) {
			throw new Error('Judul formulir wajib diisi.');
		}

		const id = crypto.randomUUID();
		const slug = data.slug?.trim()
			? await this.generateUniqueSlug(tenantId, data.slug)
			: await this.generateUniqueSlug(tenantId, data.title);

		const defaultFields: FormFieldDefinition[] = data.fields || [
			{
				id: `fld_${crypto.randomBytes(4).toString('hex')}`,
				type: 'short_text',
				label: 'Nama Lengkap',
				placeholder: 'Tuliskan nama Anda',
				required: true
			},
			{
				id: `fld_${crypto.randomBytes(4).toString('hex')}`,
				type: 'email',
				label: 'Alamat Email',
				placeholder: 'email@example.com',
				required: true
			}
		];

		const defaultSettings: FormSettings = {
			submitButtonText: 'Kirim Tanggapan',
			confirmationMessage: 'Terima kasih! Tanggapan Anda telah berhasil terekam.',
			...data.settings
		};

		await db.insert(customForms).values({
			id,
			tenantId,
			authorId,
			title: data.title.trim(),
			slug,
			description: data.description?.trim() || null,
			fields: JSON.stringify(defaultFields),
			settings: JSON.stringify(defaultSettings),
			status: data.status || 'draft',
			responseCount: 0
		});

		await logActivity({
			userId: authorId || undefined,
			action: 'forms.form_created',
			entity: 'custom_form',
			details: `Formulir baru "${data.title}" dibuat (slug: ${slug})`,
			event
		});

		const [created] = await db
			.select()
			.from(customForms)
			.where(and(eq(customForms.id, id), eq(customForms.tenantId, tenantId)));

		return created;
	},

	/**
	 * Update an existing form
	 */
	async updateForm(
		tenantId: string,
		id: string,
		data: UpdateFormInput,
		event?: RequestEvent
	): Promise<CustomForm> {
		const [form] = await db
			.select()
			.from(customForms)
			.where(and(eq(customForms.id, id), eq(customForms.tenantId, tenantId)));

		if (!form) throw new Error('Formulir tidak ditemukan.');

		const updates: Partial<typeof customForms.$inferInsert> = {};

		if (data.title !== undefined) {
			if (!data.title.trim()) throw new Error('Judul formulir tidak boleh kosong.');
			updates.title = data.title.trim();
		}

		if (data.slug !== undefined) {
			const cleanSlug = data.slug.trim();
			if (cleanSlug && cleanSlug !== form.slug) {
				updates.slug = await this.generateUniqueSlug(tenantId, cleanSlug, id);
			}
		}

		if (data.description !== undefined) {
			updates.description = data.description?.trim() || null;
		}

		if (data.fields !== undefined) {
			updates.fields = JSON.stringify(data.fields);
		}

		if (data.settings !== undefined) {
			updates.settings = JSON.stringify(data.settings);
		}

		if (data.status !== undefined) {
			updates.status = data.status;
		}

		await db
			.update(customForms)
			.set(updates)
			.where(and(eq(customForms.id, id), eq(customForms.tenantId, tenantId)));

		await logActivity({
			userId: event?.locals?.user?.id,
			action: 'forms.form_updated',
			entity: 'custom_form',
			details: `Formulir "${updates.title || form.title}" diperbarui`,
			event
		});

		const [updated] = await db
			.select()
			.from(customForms)
			.where(and(eq(customForms.id, id), eq(customForms.tenantId, tenantId)));

		return updated;
	},

	/**
	 * Delete a form and its submissions
	 */
	async deleteForm(tenantId: string, id: string, event?: RequestEvent) {
		const [form] = await db
			.select({ title: customForms.title })
			.from(customForms)
			.where(and(eq(customForms.id, id), eq(customForms.tenantId, tenantId)));

		await db
			.delete(customForms)
			.where(and(eq(customForms.id, id), eq(customForms.tenantId, tenantId)));

		await logActivity({
			userId: event?.locals?.user?.id,
			action: 'forms.form_deleted',
			entity: 'custom_form',
			details: `Formulir "${form?.title || id}" dihapus permanen beserta seluruh responsnya`,
			event
		});

		return { success: true };
	},

	/**
	 * Submit a public response to a form
	 */
	async submitResponse(
		tenantId: string,
		formId: string,
		rawAnswers: Record<string, any>,
		clientInfo: {
			ipAddress?: string;
			userAgent?: string;
			respondentEmail?: string;
			respondentName?: string;
		} = {},
		event?: RequestEvent
	) {
		const form = await this.getFormById(tenantId, formId);
		if (!form) throw new Error('Formulir tidak ditemukan.');

		const isWorkspaceUser = !!event?.locals?.user;

		if (form.status === 'closed') {
			throw new Error(
				form.parsedSettings.closedMessage ||
					'Formulir ini telah ditutup dan sedang tidak menerima tanggapan baru.'
			);
		}

		if (form.status === 'draft' && !isWorkspaceUser) {
			throw new Error('Formulir ini masih dalam tahap draf dan belum dibuka untuk umum.');
		}

		// Check max responses limit if configured
		if (form.parsedSettings.maxResponses && form.responseCount >= form.parsedSettings.maxResponses) {
			throw new Error(
				form.parsedSettings.closedMessage ||
					'Kuota tanggapan untuk formulir ini telah terpenuhi.'
			);
		}

		// Validate required fields
		for (const field of form.parsedFields) {
			const val = rawAnswers[field.id];
			if (field.required) {
				if (val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0)) {
					throw new Error(`Pertanyaan "${field.label}" wajib diisi.`);
				}
			}

			// Validate email format if field is email type
			if (field.type === 'email' && val) {
				const s = String(val).trim();
				if (!s.includes('@') || !s.includes('.')) {
					throw new Error(`Format email pada "${field.label}" tidak valid.`);
				}
			}
		}

		// Extract respondent identity if available
		let respondentEmail = clientInfo.respondentEmail;
		let respondentName = clientInfo.respondentName;

		for (const field of form.parsedFields) {
			if (!respondentEmail && field.type === 'email' && rawAnswers[field.id]) {
				respondentEmail = String(rawAnswers[field.id]).trim().toLowerCase();
			}
			if (!respondentName && (field.label.toLowerCase().includes('nama') || field.label.toLowerCase().includes('name')) && rawAnswers[field.id]) {
				respondentName = String(rawAnswers[field.id]).trim();
			}
		}

		const submissionId = crypto.randomUUID();

		await db.insert(formSubmissions).values({
			id: submissionId,
			tenantId,
			formId,
			respondentEmail: respondentEmail || null,
			respondentName: respondentName || null,
			data: JSON.stringify(rawAnswers),
			ipAddress: clientInfo.ipAddress || null,
			userAgent: clientInfo.userAgent || null
		});

		// Increment responseCount
		await db
			.update(customForms)
			.set({ responseCount: sql`${customForms.responseCount} + 1` })
			.where(eq(customForms.id, formId));

		// Kirim email notifikasi via Background Job Queue (Non-Blocking)
		if (form.parsedSettings.notifyEmail) {
			try {
				await queue.sendEmail({
					to: form.parsedSettings.notifyEmail,
					subject: `[Tanggapan Baru] ${form.title}`,
					text: `Ada tanggapan baru masuk untuk formulir "${form.title}" dari ${respondentName || respondentEmail || 'Responden Publik'}.`,
					html: `
						<div style="font-family: sans-serif; padding: 20px; color: #1e293b;">
							<h3>Tanggapan Baru Masuk</h3>
							<p>Formulir: <strong>${form.title}</strong></p>
							<p>Pengirim: <strong>${respondentName || '-'}</strong> (${respondentEmail || 'Anonim'})</p>
							<p><a href="/forms/${form.id}/responses" style="display:inline-block; padding: 10px 18px; background: #4f46e5; color: #fff; text-decoration: none; border-radius: 8px; font-weight: bold;">Buka Rekapitulasi Jawaban</a></p>
						</div>
					`
				});
			} catch (err) {
				console.error('Failed to queue form notification email:', err);
			}
		}

		// Kirim event ke Outbound Webhook via Job Queue
		try {
			await queue.dispatchWebhook(tenantId, 'form.submitted', {
				formId: form.id,
				formTitle: form.title,
				submissionId,
				respondentName: respondentName || null,
				respondentEmail: respondentEmail || null,
				submittedAt: new Date().toISOString()
			});
		} catch (whErr) {
			console.warn('Could not queue outbound form.submitted webhook:', whErr);
		}

		await logActivity({
			action: 'forms.response_submitted',
			entity: 'form_submission',
			details: `Tanggapan baru diterima untuk formulir "${form.title}"`,
			event
		});

		return {
			success: true,
			submissionId,
			confirmationMessage:
				form.parsedSettings.confirmationMessage ||
				'Terima kasih! Tanggapan Anda telah berhasil terekam.',
			redirectUrl: form.parsedSettings.redirectUrl || null
		};
	},

	/**
	 * Get paginated submissions for a specific form
	 */
	async getSubmissions(tenantId: string, formId: string, filters: { page?: number; limit?: number } = {}) {
		const page = Math.max(1, filters.page || 1);
		const limit = Math.max(1, Math.min(200, filters.limit || 20));
		const offset = (page - 1) * limit;

		const whereClause = and(
			eq(formSubmissions.tenantId, tenantId),
			eq(formSubmissions.formId, formId)
		);

		const [items, totalRes] = await Promise.all([
			db
				.select()
				.from(formSubmissions)
				.where(whereClause)
				.orderBy(desc(formSubmissions.submittedAt))
				.limit(limit)
				.offset(offset),
			db.select({ count: sql<number>`count(*)` }).from(formSubmissions).where(whereClause)
		]);

		const total = Number(totalRes[0]?.count || 0);
		const totalPages = Math.ceil(total / limit) || 1;

		const parsedItems = items.map((item) => {
			let parsedData: Record<string, any> = {};
			try {
				parsedData = JSON.parse(item.data || '{}');
			} catch {
				parsedData = {};
			}
			return {
				...item,
				parsedData
			};
		});

		return {
			items: parsedItems,
			total,
			totalPages,
			page,
			limit
		};
	},

	/**
	 * Calculate automated visual analytics summary for all questions in a form
	 */
	async getAnalyticsSummary(tenantId: string, formId: string) {
		const form = await this.getFormById(tenantId, formId);
		if (!form) throw new Error('Formulir tidak ditemukan.');

		const submissions = await db
			.select({ data: formSubmissions.data, submittedAt: formSubmissions.submittedAt })
			.from(formSubmissions)
			.where(and(eq(formSubmissions.tenantId, tenantId), eq(formSubmissions.formId, formId)))
			.orderBy(desc(formSubmissions.submittedAt));

		const totalSubmissions = submissions.length;

		// Parse all submissions
		const answersList: Record<string, any>[] = [];
		for (const sub of submissions) {
			try {
				answersList.push(JSON.parse(sub.data || '{}'));
			} catch {
				// Ignore malformed
			}
		}

		// Calculate per-field analytics
		const fieldSummaries = form.parsedFields.map((field) => {
			const answers = answersList
				.map((ans) => ans[field.id])
				.filter((v) => v !== undefined && v !== null && v !== '');

			const responseCount = answers.length;

			if (field.type === 'multiple_choice' || field.type === 'dropdown') {
				const counts: Record<string, number> = {};
				for (const opt of field.options || []) {
					counts[opt] = 0;
				}
				for (const val of answers) {
					const str = String(val);
					counts[str] = (counts[str] || 0) + 1;
				}

				const distribution = Object.entries(counts).map(([option, count]) => ({
					option,
					count,
					percentage: responseCount > 0 ? Math.round((count / responseCount) * 100) : 0
				}));

				return {
					field,
					responseCount,
					kind: 'choice' as const,
					distribution
				};
			}

			if (field.type === 'checkboxes') {
				const counts: Record<string, number> = {};
				for (const opt of field.options || []) {
					counts[opt] = 0;
				}
				for (const val of answers) {
					const selectedArr = Array.isArray(val) ? val : [val];
					for (const opt of selectedArr) {
						const str = String(opt);
						counts[str] = (counts[str] || 0) + 1;
					}
				}

				const distribution = Object.entries(counts).map(([option, count]) => ({
					option,
					count,
					percentage: responseCount > 0 ? Math.round((count / responseCount) * 100) : 0
				}));

				return {
					field,
					responseCount,
					kind: 'choice' as const,
					distribution
				};
			}

			if (field.type === 'rating' || field.type === 'number') {
				const numericVals = answers.map(Number).filter((n) => !isNaN(n));
				const sum = numericVals.reduce((acc, curr) => acc + curr, 0);
				const average = numericVals.length > 0 ? +(sum / numericVals.length).toFixed(1) : 0;

				const minRating = field.minRating || 1;
				const maxRating = field.maxRating || 5;
				const distribution: Array<{ rating: number; count: number; percentage: number }> = [];

				if (field.type === 'rating') {
					for (let r = minRating; r <= maxRating; r++) {
						const count = numericVals.filter((n) => n === r).length;
						distribution.push({
							rating: r,
							count,
							percentage: numericVals.length > 0 ? Math.round((count / numericVals.length) * 100) : 0
						});
					}
				}

				return {
					field,
					responseCount,
					kind: 'numeric' as const,
					average,
					distribution
				};
			}

			// Text, date, time, email
			return {
				field,
				responseCount,
				kind: 'text' as const,
				recentAnswers: answers.slice(0, 15).map(String)
			};
		});

		return {
			form,
			totalSubmissions,
			fieldSummaries
		};
	},

	/**
	 * Delete an individual submission
	 */
	async deleteSubmission(tenantId: string, submissionId: string, event?: RequestEvent) {
		const [sub] = await db
			.select({ formId: formSubmissions.formId })
			.from(formSubmissions)
			.where(and(eq(formSubmissions.id, submissionId), eq(formSubmissions.tenantId, tenantId)));

		if (sub) {
			await db
				.delete(formSubmissions)
				.where(and(eq(formSubmissions.id, submissionId), eq(formSubmissions.tenantId, tenantId)));

			// Decrement responseCount
			await db
				.update(customForms)
				.set({ responseCount: sql`greatest(0, ${customForms.responseCount} - 1)` })
				.where(eq(customForms.id, sub.formId));

			await logActivity({
				userId: event?.locals?.user?.id,
				action: 'forms.submission_deleted',
				entity: 'form_submission',
				details: `Tanggapan ID ${submissionId} dihapus`,
				event
			});
		}

		return { success: true };
	},

	/**
	 * Export 100% of all submissions for a form into standard CSV format with UTF-8 BOM
	 */
	async exportSubmissionsCsv(tenantId: string, formId: string): Promise<{ filename: string; content: string }> {
		const form = await this.getFormById(tenantId, formId);
		if (!form) throw new Error('Formulir tidak ditemukan.');

		const submissions = await db
			.select()
			.from(formSubmissions)
			.where(and(eq(formSubmissions.tenantId, tenantId), eq(formSubmissions.formId, formId)))
			.orderBy(desc(formSubmissions.submittedAt));

		const headers = [
			'Waktu Pengiriman',
			'Email Responden',
			'Nama Responden',
			'IP Address',
			...form.parsedFields.map((f) => sanitizeCsvCell(f.label))
		];

		const rows = submissions.map((sub) => {
			let parsedData: Record<string, any> = {};
			try {
				parsedData = JSON.parse(sub.data || '{}');
			} catch {
				parsedData = {};
			}

			const dateStr = sub.submittedAt ? new Date(sub.submittedAt).toISOString() : '';
			const fieldVals = form.parsedFields.map((f) => {
				const val = parsedData[f.id];
				if (val === undefined || val === null) return '""';
				if (Array.isArray(val)) {
					return sanitizeCsvCell(val.join(', '));
				}
				return sanitizeCsvCell(String(val));
			});

			return [
				sanitizeCsvCell(dateStr),
				sanitizeCsvCell(sub.respondentEmail || ''),
				sanitizeCsvCell(sub.respondentName || ''),
				sanitizeCsvCell(sub.ipAddress || ''),
				...fieldVals
			].join(',');
		});

		const content = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
		const filename = `tanggapan-${form.slug}-${new Date().toISOString().slice(0, 10)}.csv`;

		return { filename, content };
	},

	/**
	 * Install Plugin Tables (DDL Migration runner)
	 */
	async installPluginTables(): Promise<void> {
		await db.execute(sql`
			CREATE TABLE IF NOT EXISTS \`custom_forms\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`author_id\` varchar(36),
				\`title\` varchar(255) NOT NULL,
				\`slug\` varchar(120) NOT NULL,
				\`description\` text,
				\`fields\` text NOT NULL,
				\`settings\` text,
				\`status\` enum('draft','published','closed') NOT NULL DEFAULT 'draft',
				\`response_count\` int NOT NULL DEFAULT 0,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`custom_forms_tenant_id_fk\` (\`tenant_id\`),
				KEY \`custom_forms_author_id_fk\` (\`author_id\`),
				CONSTRAINT \`custom_forms_tenant_id_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`custom_forms_author_id_fk\` FOREIGN KEY (\`author_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);

		await db.execute(sql`
			CREATE TABLE IF NOT EXISTS \`form_submissions\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`form_id\` varchar(36) NOT NULL,
				\`respondent_email\` varchar(255),
				\`respondent_name\` varchar(255),
				\`data\` text NOT NULL,
				\`ip_address\` varchar(100),
				\`user_agent\` varchar(255),
				\`submitted_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`form_submissions_tenant_id_fk\` (\`tenant_id\`),
				KEY \`form_submissions_form_id_fk\` (\`form_id\`),
				CONSTRAINT \`form_submissions_tenant_id_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`form_submissions_form_id_fk\` FOREIGN KEY (\`form_id\`) REFERENCES \`custom_forms\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
	},

	/**
	 * Uninstall Plugin Tables
	 */
	async uninstallPluginTables(purgeData = false): Promise<void> {
		if (purgeData) {
			await db.execute(sql`DROP TABLE IF EXISTS \`form_submissions\`;`);
			await db.execute(sql`DROP TABLE IF EXISTS \`custom_forms\`;`);
		}
	}
};
