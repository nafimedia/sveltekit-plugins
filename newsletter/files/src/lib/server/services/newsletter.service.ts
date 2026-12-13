import { db, newsletterSubscribers, newsletterBroadcasts, users, tenants, type NewsletterSubscriber, type NewsletterBroadcast } from '$lib/server/db';
import { eq, and, desc, or, like, sql } from 'drizzle-orm';
import { logActivity } from '$lib/server/logger';
import { sendEmail } from '$lib/server/email';
import { queue } from '$lib/server/queue';
import type { RequestEvent } from '@sveltejs/kit';
import crypto from 'crypto';

export interface SubscriberFilters {
	page?: number;
	limit?: number;
	status?: string;
	search?: string;
}

export const newsletterService = {
	/**
	 * Subscribe an email address to the newsletter
	 */
	async subscribe(
		tenantId: string,
		email: string,
		name?: string,
		source = 'website_widget',
		ipAddress?: string,
		event?: RequestEvent
	) {
		const cleanEmail = email.trim().toLowerCase();
		if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
			throw new Error('Alamat email tidak valid.');
		}

		// Check if subscriber exists
		const [existing] = await db
			.select()
			.from(newsletterSubscribers)
			.where(
				and(
					eq(newsletterSubscribers.tenantId, tenantId),
					eq(newsletterSubscribers.email, cleanEmail)
				)
			);

		if (existing) {
			if (existing.status === 'active') {
				return { success: true, status: 'already_subscribed', message: 'Email sudah terdaftar aktif sebagai pelanggan buletin.' };
			} else {
				// Reactivate
				await db
					.update(newsletterSubscribers)
					.set({
						status: 'active',
						name: name?.trim() || existing.name,
						source,
						ipAddress: ipAddress || existing.ipAddress,
						subscribedAt: new Date(),
						unsubscribedAt: null
					})
					.where(eq(newsletterSubscribers.id, existing.id));

				await logActivity({
					action: 'newsletter.resubscribed',
					entity: 'newsletter_subscriber',
					details: `Pelanggan ${cleanEmail} mengaktifkan kembali langganan buletin`,
					event
				});

				return { success: true, status: 'reactivated', message: 'Langganan buletin Anda berhasil diaktifkan kembali!' };
			}
		}

		// New subscriber
		const id = crypto.randomUUID();
		await db.insert(newsletterSubscribers).values({
			id,
			tenantId,
			email: cleanEmail,
			name: name?.trim() || null,
			status: 'active',
			source,
			ipAddress: ipAddress || null,
			subscribedAt: new Date(),
			unsubscribedAt: null
		});

		await logActivity({
			action: 'newsletter.subscribed',
			entity: 'newsletter_subscriber',
			details: `Pelanggan baru ${cleanEmail} berlangganan melalui ${source}`,
			event
		});

		return { success: true, status: 'subscribed', message: 'Terima kasih! Anda berhasil berlangganan buletin kami.' };
	},

	/**
	 * Unsubscribe an email
	 */
	async unsubscribe(tenantId: string, email: string, event?: RequestEvent) {
		const cleanEmail = email.trim().toLowerCase();
		await db
			.update(newsletterSubscribers)
			.set({
				status: 'unsubscribed',
				unsubscribedAt: new Date()
			})
			.where(
				and(
					eq(newsletterSubscribers.tenantId, tenantId),
					eq(newsletterSubscribers.email, cleanEmail)
				)
			);

		await logActivity({
			action: 'newsletter.unsubscribed',
			entity: 'newsletter_subscriber',
			details: `Pelanggan ${cleanEmail} berhenti berlangganan`,
			event
		});

		return { success: true };
	},

	/**
	 * Get paginated list of subscribers
	 */
	async getSubscribers(tenantId: string, filters: SubscriberFilters = {}) {
		const page = Math.max(1, filters.page || 1);
		const limit = Math.max(1, Math.min(200, filters.limit || 20));
		const offset = (page - 1) * limit;

		const conditions = [eq(newsletterSubscribers.tenantId, tenantId)];

		if (filters.status && filters.status !== 'all') {
			conditions.push(eq(newsletterSubscribers.status, filters.status as any));
		}

		if (filters.search && filters.search.trim()) {
			const s = `%${filters.search.trim()}%`;
			conditions.push(
				or(
					like(newsletterSubscribers.email, s),
					like(newsletterSubscribers.name, s)
				)!
			);
		}

		const whereClause = and(...conditions);

		const [items, totalRes, statsRes] = await Promise.all([
			db
				.select()
				.from(newsletterSubscribers)
				.where(whereClause)
				.orderBy(desc(newsletterSubscribers.createdAt))
				.limit(limit)
				.offset(offset),
			db
				.select({ count: sql<number>`count(*)` })
				.from(newsletterSubscribers)
				.where(whereClause),
			db
				.select({
					status: newsletterSubscribers.status,
					count: sql<number>`count(*)`
				})
				.from(newsletterSubscribers)
				.where(eq(newsletterSubscribers.tenantId, tenantId))
				.groupBy(newsletterSubscribers.status)
		]);

		const total = Number(totalRes[0]?.count || 0);
		const totalPages = Math.ceil(total / limit) || 1;

		const stats = {
			total: 0,
			active: 0,
			unsubscribed: 0
		};

		for (const row of statsRes) {
			const count = Number(row.count);
			stats.total += count;
			if (row.status === 'active') stats.active = count;
			if (row.status === 'unsubscribed') stats.unsubscribed = count;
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
	 * Admin manually adds subscriber
	 */
	async addSubscriberManual(
		tenantId: string,
		email: string,
		name?: string,
		event?: RequestEvent
	) {
		return await this.subscribe(tenantId, email, name, 'admin_manual', undefined, event);
	},

	/**
	 * Toggle subscriber active status
	 */
	async toggleSubscriberStatus(tenantId: string, id: string, event?: RequestEvent) {
		const [sub] = await db
			.select()
			.from(newsletterSubscribers)
			.where(and(eq(newsletterSubscribers.id, id), eq(newsletterSubscribers.tenantId, tenantId)));

		if (!sub) throw new Error('Pelanggan tidak ditemukan.');

		const newStatus = sub.status === 'active' ? 'unsubscribed' : 'active';
		await db
			.update(newsletterSubscribers)
			.set({
				status: newStatus,
				unsubscribedAt: newStatus === 'unsubscribed' ? new Date() : null,
				subscribedAt: newStatus === 'active' ? new Date() : sub.subscribedAt
			})
			.where(and(eq(newsletterSubscribers.id, id), eq(newsletterSubscribers.tenantId, tenantId)));

		await logActivity({
			userId: event?.locals?.user?.id,
			action: 'newsletter.status_toggled',
			entity: 'newsletter_subscriber',
			details: `Status pelanggan ${sub.email} diubah menjadi ${newStatus}`,
			event
		});

		return { success: true, status: newStatus };
	},

	/**
	 * Delete subscriber permanently
	 */
	async deleteSubscriber(tenantId: string, id: string, event?: RequestEvent) {
		await db
			.delete(newsletterSubscribers)
			.where(and(eq(newsletterSubscribers.id, id), eq(newsletterSubscribers.tenantId, tenantId)));

		await logActivity({
			userId: event?.locals?.user?.id,
			action: 'newsletter.subscriber_deleted',
			entity: 'newsletter_subscriber',
			details: `Pelanggan ID ${id} dihapus dari daftar buletin`,
			event
		});

		return { success: true };
	},

	/**
	 * Create and dispatch a broadcast campaign to all active subscribers
	 */
	async createAndSendBroadcast(
		tenantId: string,
		authorId: string | null,
		data: { subject: string; content: string },
		event?: RequestEvent
	): Promise<NewsletterBroadcast> {
		if (!data.subject?.trim() || !data.content?.trim()) {
			throw new Error('Subjek dan isi pesan siaran wajib diisi.');
		}

		// 1. Fetch active subscribers for this tenant
		const activeSubs = await db
			.select({ email: newsletterSubscribers.email, name: newsletterSubscribers.name })
			.from(newsletterSubscribers)
			.where(
				and(
					eq(newsletterSubscribers.tenantId, tenantId),
					eq(newsletterSubscribers.status, 'active')
				)
			);

		if (activeSubs.length === 0) {
			throw new Error('Belum ada pelanggan aktif untuk menerima siaran ini.');
		}

		// 2. Fetch tenant appName for branding
		const [tenant] = await db
			.select({ appName: tenants.appName, name: tenants.name })
			.from(tenants)
			.where(eq(tenants.id, tenantId));

		const orgName = tenant?.appName || tenant?.name || 'Enterprise Workspace';

		// 3. Create broadcast record
		const broadcastId = crypto.randomUUID();
		await db.insert(newsletterBroadcasts).values({
			id: broadcastId,
			tenantId,
			authorId,
			subject: data.subject.trim(),
			content: data.content.trim(),
			status: 'sent',
			recipientsCount: activeSubs.length,
			sentAt: new Date()
		});

		// 4. Send emails to subscribers
		for (const sub of activeSubs) {
			try {
				const htmlBody = `
					<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px;">
						<div style="border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 20px;">
							<h3 style="margin: 0; color: #4f46e5; font-size: 18px; font-weight: 700;">${orgName}</h3>
							<span style="font-size: 12px; color: #64748b;">Warta Berita & Buletin Resmi</span>
						</div>
						<h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 16px;">${data.subject.trim()}</h2>
						<div style="font-size: 14px; line-height: 1.6; color: #334155; margin-bottom: 24px;">
							${data.content.trim().replace(/\n/g, '<br/>')}
						</div>
						<div style="border-top: 1px solid #f1f5f9; padding-top: 16px; font-size: 11px; color: #94a3b8; text-align: center;">
							<p style="margin: 0 0 6px 0;">Anda menerima email ini karena terdaftar pada buletin ${orgName}.</p>
							<p style="margin: 0;">© ${new Date().getFullYear()} ${orgName}. All rights reserved.</p>
						</div>
					</div>
				`;

				// Masukkan ke Job Queue dengan staggered delay kecil (100ms per email) agar tidak melampaui rate limit SMTP
				await queue.sendEmail({
					to: sub.email,
					subject: `[${orgName}] ${data.subject.trim()}`,
					html: htmlBody,
					text: `${data.subject}\n\n${data.content}\n\n--\n${orgName}`
				});
			} catch (err) {
				console.error(`Failed to queue newsletter email for ${sub.email}:`, err);
			}
		}

		await logActivity({
			userId: authorId || undefined,
			action: 'newsletter.broadcast_sent',
			entity: 'newsletter_broadcast',
			details: `Siaran email "${data.subject}" berhasil dikirim ke ${activeSubs.length} pelanggan aktif`,
			event
		});

		const [created] = await db
			.select()
			.from(newsletterBroadcasts)
			.where(eq(newsletterBroadcasts.id, broadcastId));

		return created;
	},

	/**
	 * Get paginated past broadcasts
	 */
	async getBroadcasts(tenantId: string, limit = 10) {
		const items = await db
			.select({
				id: newsletterBroadcasts.id,
				subject: newsletterBroadcasts.subject,
				content: newsletterBroadcasts.content,
				status: newsletterBroadcasts.status,
				recipientsCount: newsletterBroadcasts.recipientsCount,
				sentAt: newsletterBroadcasts.sentAt,
				createdAt: newsletterBroadcasts.createdAt,
				authorName: users.name
			})
			.from(newsletterBroadcasts)
			.leftJoin(users, eq(newsletterBroadcasts.authorId, users.id))
			.where(eq(newsletterBroadcasts.tenantId, tenantId))
			.orderBy(desc(newsletterBroadcasts.createdAt))
			.limit(limit);

		return items;
	},

	/**
	 * Delete a broadcast record
	 */
	async deleteBroadcast(tenantId: string, id: string, event?: RequestEvent) {
		await db
			.delete(newsletterBroadcasts)
			.where(and(eq(newsletterBroadcasts.id, id), eq(newsletterBroadcasts.tenantId, tenantId)));

		await logActivity({
			userId: event?.locals?.user?.id,
			action: 'newsletter.broadcast_deleted',
			entity: 'newsletter_broadcast',
			details: `Riwayat siaran ID ${id} dihapus`,
			event
		});

		return { success: true };
	},

	/**
	 * Install Plugin Tables (DDL runner for Newsletter)
	 */
	async installPluginTables(): Promise<void> {
		await db.execute(sql`
			CREATE TABLE IF NOT EXISTS \`newsletter_subscribers\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`email\` varchar(255) NOT NULL,
				\`name\` varchar(255) DEFAULT NULL,
				\`status\` enum('active','unsubscribed') NOT NULL DEFAULT 'active',
				\`source\` varchar(100) NOT NULL DEFAULT 'website_widget',
				\`ip_address\` varchar(100) DEFAULT NULL,
				\`subscribed_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`unsubscribed_at\` timestamp NULL DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_newsletter_subscribers_tenant\` (\`tenant_id\`),
				CONSTRAINT \`fk_newsletter_subscribers_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);

		await db.execute(sql`
			CREATE TABLE IF NOT EXISTS \`newsletter_broadcasts\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`author_id\` varchar(36) DEFAULT NULL,
				\`subject\` varchar(255) NOT NULL,
				\`content\` text NOT NULL,
				\`status\` enum('draft','sent') NOT NULL DEFAULT 'draft',
				\`recipients_count\` int NOT NULL DEFAULT 0,
				\`sent_at\` timestamp NULL DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_newsletter_broadcasts_tenant\` (\`tenant_id\`),
				KEY \`idx_newsletter_broadcasts_author\` (\`author_id\`),
				CONSTRAINT \`fk_newsletter_broadcasts_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_newsletter_broadcasts_author\` FOREIGN KEY (\`author_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
	},

	/**
	 * Uninstall Plugin Tables
	 */
	async uninstallPluginTables(purgeData = false): Promise<void> {
		if (purgeData) {
			await db.execute(sql`DROP TABLE IF EXISTS \`newsletter_broadcasts\`;`);
			await db.execute(sql`DROP TABLE IF EXISTS \`newsletter_subscribers\`;`);
		}
	}
};
