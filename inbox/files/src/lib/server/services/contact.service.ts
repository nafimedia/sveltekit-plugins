import { db, contactInquiries, users, type ContactInquiry } from '$lib/server/db';
import { eq, and, desc, or, like, sql } from 'drizzle-orm';
import { logActivity } from '$lib/server/logger';
import { sendNotification } from '$lib/server/notifications';
import type { RequestEvent } from '@sveltejs/kit';
import crypto from 'crypto';

export interface CreateInquiryInput {
	name: string;
	email: string;
	phone?: string;
	company?: string;
	subject: string;
	message: string;
	ipAddress?: string;
	userAgent?: string;
}

export interface InquiryFilters {
	page?: number;
	limit?: number;
	status?: string;
	search?: string;
}

export const contactService = {
	/**
	 * Create a new contact inquiry from public contact form
	 */
	async createInquiry(
		tenantId: string,
		data: CreateInquiryInput,
		event?: RequestEvent
	): Promise<ContactInquiry> {
		if (!data.name?.trim() || !data.email?.trim() || !data.subject?.trim() || !data.message?.trim()) {
			throw new Error('Nama, email, subjek, dan pesan wajib diisi.');
		}

		const id = crypto.randomUUID();
		const inquiryRecord = {
			id,
			tenantId,
			name: data.name.trim(),
			email: data.email.trim().toLowerCase(),
			phone: data.phone?.trim() || null,
			company: data.company?.trim() || null,
			subject: data.subject.trim(),
			message: data.message.trim(),
			status: 'new' as const,
			adminNotes: null,
			ipAddress: data.ipAddress || null,
			userAgent: data.userAgent || null
		};

		await db.insert(contactInquiries).values(inquiryRecord);

		// Notify tenant administrators in-app
		try {
			const adminUsers = await db
				.select({ id: users.id })
				.from(users)
				.where(and(eq(users.tenantId, tenantId), eq(users.role, 'admin')));

			for (const admin of adminUsers) {
				await sendNotification({
					userId: admin.id,
					title: 'Pesan Kontak Baru Masuk',
					message: `${data.name}: "${data.subject}"`,
					type: 'info',
					link: '/inbox'
				});
			}
		} catch (err) {
			console.error('Failed to notify admins of new contact inquiry:', err);
		}

		// Log activity audit
		await logActivity({
			action: 'contact.inquiry_received',
			entity: 'contact_inquiry',
			details: `Pesan baru dari ${data.name} (${data.email}): ${data.subject}`,
			event
		});

		const [created] = await db
			.select()
			.from(contactInquiries)
			.where(and(eq(contactInquiries.id, id), eq(contactInquiries.tenantId, tenantId)));

		return created;
	},

	/**
	 * Retrieve paginated inquiries with status filter and search
	 */
	async getInquiries(tenantId: string, filters: InquiryFilters = {}) {
		const page = Math.max(1, filters.page || 1);
		const limit = Math.max(1, Math.min(100, filters.limit || 15));
		const offset = (page - 1) * limit;

		const conditions = [eq(contactInquiries.tenantId, tenantId)];

		if (filters.status && filters.status !== 'all') {
			conditions.push(eq(contactInquiries.status, filters.status as any));
		}

		if (filters.search && filters.search.trim()) {
			const s = `%${filters.search.trim()}%`;
			conditions.push(
				or(
					like(contactInquiries.name, s),
					like(contactInquiries.email, s),
					like(contactInquiries.subject, s),
					like(contactInquiries.message, s),
					like(contactInquiries.company, s)
				)!
			);
		}

		const whereClause = and(...conditions);

		const [items, totalRes, statsRes] = await Promise.all([
			db
				.select()
				.from(contactInquiries)
				.where(whereClause)
				.orderBy(desc(contactInquiries.createdAt))
				.limit(limit)
				.offset(offset),
			db
				.select({ count: sql<number>`count(*)` })
				.from(contactInquiries)
				.where(whereClause),
			db
				.select({
					status: contactInquiries.status,
					count: sql<number>`count(*)`
				})
				.from(contactInquiries)
				.where(eq(contactInquiries.tenantId, tenantId))
				.groupBy(contactInquiries.status)
		]);

		const total = Number(totalRes[0]?.count || 0);
		const totalPages = Math.ceil(total / limit) || 1;

		const stats = {
			total: 0,
			new: 0,
			read: 0,
			replied: 0,
			archived: 0,
			spam: 0
		};

		for (const row of statsRes) {
			const count = Number(row.count);
			stats.total += count;
			if (row.status in stats) {
				stats[row.status as keyof typeof stats] = count;
			}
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
	 * Get single inquiry by ID and mark as read if it is new
	 */
	async getInquiryById(tenantId: string, id: string, autoMarkRead = true): Promise<ContactInquiry | null> {
		const [inquiry] = await db
			.select()
			.from(contactInquiries)
			.where(and(eq(contactInquiries.id, id), eq(contactInquiries.tenantId, tenantId)));

		if (!inquiry) return null;

		if (autoMarkRead && inquiry.status === 'new') {
			await db
				.update(contactInquiries)
				.set({ status: 'read' })
				.where(and(eq(contactInquiries.id, id), eq(contactInquiries.tenantId, tenantId)));
			inquiry.status = 'read';
		}

		return inquiry;
	},

	/**
	 * Update inquiry status & internal staff admin notes
	 */
	async updateInquiryStatus(
		tenantId: string,
		id: string,
		status: 'new' | 'read' | 'replied' | 'archived' | 'spam',
		adminNotes?: string,
		event?: RequestEvent
	) {
		const updateData: Partial<typeof contactInquiries.$inferInsert> = { status };
		if (adminNotes !== undefined) {
			updateData.adminNotes = adminNotes;
		}

		await db
			.update(contactInquiries)
			.set(updateData)
			.where(and(eq(contactInquiries.id, id), eq(contactInquiries.tenantId, tenantId)));

		await logActivity({
			userId: event?.locals?.user?.id,
			action: 'contact.status_updated',
			entity: 'contact_inquiry',
			details: `Status pesan ID ${id} diubah menjadi ${status}`,
			event
		});

		return { success: true };
	},

	/**
	 * Delete inquiry
	 */
	async deleteInquiry(tenantId: string, id: string, event?: RequestEvent) {
		await db
			.delete(contactInquiries)
			.where(and(eq(contactInquiries.id, id), eq(contactInquiries.tenantId, tenantId)));

		await logActivity({
			userId: event?.locals?.user?.id,
			action: 'contact.inquiry_deleted',
			entity: 'contact_inquiry',
			details: `Pesan ID ${id} dihapus permanen`,
			event
		});

		return { success: true };
	},

	/**
	 * Get total unread / new inquiries count
	 */
	async getUnreadCount(tenantId: string): Promise<number> {
		const [res] = await db
			.select({ count: sql<number>`count(*)` })
			.from(contactInquiries)
			.where(and(eq(contactInquiries.tenantId, tenantId), eq(contactInquiries.status, 'new')));

		return Number(res?.count || 0);
	},

	/**
	 * Install Plugin Tables (DDL runner for Contact / Inbox)
	 */
	async installPluginTables(): Promise<void> {
		await db.execute(sql`
			CREATE TABLE IF NOT EXISTS \`contact_inquiries\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`name\` varchar(255) NOT NULL,
				\`email\` varchar(255) NOT NULL,
				\`phone\` varchar(50) DEFAULT NULL,
				\`company\` varchar(255) DEFAULT NULL,
				\`subject\` varchar(255) NOT NULL,
				\`message\` text NOT NULL,
				\`status\` enum('new','read','replied','archived','spam') NOT NULL DEFAULT 'new',
				\`admin_notes\` text DEFAULT NULL,
				\`ip_address\` varchar(100) DEFAULT NULL,
				\`user_agent\` varchar(500) DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_contact_inquiries_tenant\` (\`tenant_id\`),
				CONSTRAINT \`fk_contact_inquiries_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
	},

	/**
	 * Uninstall Plugin Tables
	 */
	async uninstallPluginTables(purgeData = false): Promise<void> {
		if (purgeData) {
			await db.execute(sql`DROP TABLE IF EXISTS \`contact_inquiries\`;`);
		}
	}
};
