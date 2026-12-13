import {
	db,
	certificateTemplates,
	issuedCertificates,
	type CertificateTemplate,
	type NewCertificateTemplate,
	type IssuedCertificate,
	type NewIssuedCertificate
} from '$lib/server/db';
import { eq, and, desc, sql, like, or } from 'drizzle-orm';
import { logActivity } from '$lib/server/logger';
import type { RequestEvent } from '@sveltejs/kit';
import crypto from 'crypto';

export interface CertificateFilters {
	page?: number;
	limit?: number;
	search?: string;
	status?: 'valid' | 'revoked' | 'expired' | 'all';
	templateId?: string;
}

export interface IssueCertificateInput {
	templateId: string;
	recipientName: string;
	recipientEmail?: string;
	recipientIdentifier?: string;
	courseOrEventName: string;
	achievementText?: string;
	issueDate: string;
	expiryDate?: string;
}

export const certificateService = {
	/**
	 * Get all templates for tenant directly from database
	 */
	async getTemplates(tenantId: string): Promise<CertificateTemplate[]> {
		return db
			.select()
			.from(certificateTemplates)
			.where(eq(certificateTemplates.tenantId, tenantId))
			.orderBy(desc(certificateTemplates.createdAt));
	},

	/**
	 * Get template by ID
	 */
	async getTemplateById(tenantId: string, id: string): Promise<CertificateTemplate | null> {
		const [tpl] = await db
			.select()
			.from(certificateTemplates)
			.where(and(eq(certificateTemplates.tenantId, tenantId), eq(certificateTemplates.id, id)))
			.limit(1);

		return tpl || null;
	},

	/**
	 * Create a new template
	 */
	async createTemplate(
		tenantId: string,
		data: Omit<NewCertificateTemplate, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>,
		userId?: string,
		event?: RequestEvent
	): Promise<CertificateTemplate> {
		const id = crypto.randomUUID();
		const newTpl: NewCertificateTemplate = {
			id,
			tenantId,
			...data
		};

		await db.insert(certificateTemplates).values(newTpl);

		if (userId) {
			await logActivity({
				userId,
				action: 'certificates.template_create',
				entity: 'certificate_templates',
				details: `Membuat template sertifikat baru: ${data.title}`,
				event
			});
		}

		return (await this.getTemplateById(tenantId, id))!;
	},

	/**
	 * Update template
	 */
	async updateTemplate(
		tenantId: string,
		id: string,
		data: Partial<Omit<NewCertificateTemplate, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>>,
		userId?: string,
		event?: RequestEvent
	): Promise<CertificateTemplate | null> {
		const existing = await this.getTemplateById(tenantId, id);
		if (!existing) return null;

		await db
			.update(certificateTemplates)
			.set({
				...data,
				updatedAt: new Date()
			})
			.where(and(eq(certificateTemplates.tenantId, tenantId), eq(certificateTemplates.id, id)));

		if (userId) {
			await logActivity({
				userId,
				action: 'certificates.template_update',
				entity: 'certificate_templates',
				details: `Memperbarui template sertifikat: ${existing.title}`,
				event
			});
		}

		return this.getTemplateById(tenantId, id);
	},

	/**
	 * Delete template
	 */
	async deleteTemplate(tenantId: string, id: string, userId?: string, event?: RequestEvent): Promise<boolean> {
		const existing = await this.getTemplateById(tenantId, id);
		if (!existing) return false;

		await db
			.delete(certificateTemplates)
			.where(and(eq(certificateTemplates.tenantId, tenantId), eq(certificateTemplates.id, id)));

		if (userId) {
			await logActivity({
				userId,
				action: 'certificates.template_delete',
				entity: 'certificate_templates',
				details: `Menghapus template sertifikat: ${existing.title}`,
				event
			});
		}

		return true;
	},

	/**
	 * Get KPI statistics
	 */
	async getStats(tenantId: string) {
		const [totalRes] = await db
			.select({ count: sql<number>`count(*)` })
			.from(issuedCertificates)
			.where(eq(issuedCertificates.tenantId, tenantId));

		const [validRes] = await db
			.select({ count: sql<number>`count(*)` })
			.from(issuedCertificates)
			.where(and(eq(issuedCertificates.tenantId, tenantId), eq(issuedCertificates.status, 'valid')));

		const [revokedRes] = await db
			.select({ count: sql<number>`count(*)` })
			.from(issuedCertificates)
			.where(and(eq(issuedCertificates.tenantId, tenantId), eq(issuedCertificates.status, 'revoked')));

		const [templatesRes] = await db
			.select({ count: sql<number>`count(*)` })
			.from(certificateTemplates)
			.where(eq(certificateTemplates.tenantId, tenantId));

		return {
			totalIssued: Number(totalRes?.count || 0),
			validCount: Number(validRes?.count || 0),
			revokedCount: Number(revokedRes?.count || 0),
			templateCount: Number(templatesRes?.count || 0)
		};
	},

	/**
	 * Get issued certificates with pagination and search
	 */
	async getCertificates(tenantId: string, filters: CertificateFilters = {}) {
		const page = Math.max(1, filters.page || 1);
		const limit = Math.max(1, Math.min(100, filters.limit || 15));
		const offset = (page - 1) * limit;

		const conditions = [eq(issuedCertificates.tenantId, tenantId)];

		if (filters.status && filters.status !== 'all') {
			conditions.push(eq(issuedCertificates.status, filters.status));
		}

		if (filters.templateId) {
			conditions.push(eq(issuedCertificates.templateId, filters.templateId));
		}

		if (filters.search) {
			const term = `%${filters.search.trim()}%`;
			conditions.push(
				or(
					like(issuedCertificates.recipientName, term),
					like(issuedCertificates.certificateNumber, term),
					like(issuedCertificates.courseOrEventName, term),
					like(issuedCertificates.recipientIdentifier, term)
				)!
			);
		}

		const whereClause = and(...conditions);

		const [countRes] = await db
			.select({ count: sql<number>`count(*)` })
			.from(issuedCertificates)
			.where(whereClause);

		const total = Number(countRes?.count || 0);

		const items = await db
			.select({
				certificate: issuedCertificates,
				template: certificateTemplates
			})
			.from(issuedCertificates)
			.leftJoin(certificateTemplates, eq(issuedCertificates.templateId, certificateTemplates.id))
			.where(whereClause)
			.orderBy(desc(issuedCertificates.createdAt))
			.limit(limit)
			.offset(offset);

		return {
			items,
			total,
			page,
			limit,
			totalPages: Math.ceil(total / limit)
		};
	},

	/**
	 * Issue a single certificate
	 */
	async issueCertificate(
		tenantId: string,
		input: IssueCertificateInput,
		userId?: string,
		event?: RequestEvent
	): Promise<IssuedCertificate> {
		const id = crypto.randomUUID();
		const verificationCode = crypto.randomBytes(16).toString('hex');
		
		// Generate formatted certificate number: CERT-YYYY-[6-CHAR-RANDOM]
		const year = new Date().getFullYear();
		const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
		const certificateNumber = `CERT-${year}-${randomSuffix}`;

		const newCert: NewIssuedCertificate = {
			id,
			tenantId,
			templateId: input.templateId,
			certificateNumber,
			recipientName: input.recipientName.trim(),
			recipientEmail: input.recipientEmail?.trim() || null,
			recipientIdentifier: input.recipientIdentifier?.trim() || null,
			courseOrEventName: input.courseOrEventName.trim(),
			achievementText: input.achievementText?.trim() || null,
			issueDate: input.issueDate,
			expiryDate: input.expiryDate || null,
			verificationCode,
			status: 'valid'
		};

		await db.insert(issuedCertificates).values(newCert);

		if (userId) {
			await logActivity({
				userId,
				action: 'certificates.issue',
				entity: 'issued_certificates',
				details: `Menerbitkan sertifikat ${certificateNumber} untuk: ${newCert.recipientName}`,
				event
			});
		}

		const [created] = await db
			.select()
			.from(issuedCertificates)
			.where(eq(issuedCertificates.id, id));

		return created;
	},

	/**
	 * Bulk issue certificates from an array
	 */
	async bulkIssue(
		tenantId: string,
		templateId: string,
		recipients: Array<{
			recipientName: string;
			recipientEmail?: string;
			recipientIdentifier?: string;
			courseOrEventName: string;
			achievementText?: string;
			issueDate: string;
		}>,
		userId?: string,
		event?: RequestEvent
	): Promise<{ count: number }> {
		if (recipients.length === 0) return { count: 0 };

		const year = new Date().getFullYear();
		const records: NewIssuedCertificate[] = recipients.map((r, index) => {
			const id = crypto.randomUUID();
			const verificationCode = crypto.randomBytes(16).toString('hex');
			const randomSuffix = (Date.now().toString(36) + index.toString(36)).slice(-6).toUpperCase();
			const certificateNumber = `CERT-${year}-${randomSuffix}`;

			return {
				id,
				tenantId,
				templateId,
				certificateNumber,
				recipientName: r.recipientName.trim(),
				recipientEmail: r.recipientEmail?.trim() || null,
				recipientIdentifier: r.recipientIdentifier?.trim() || null,
				courseOrEventName: r.courseOrEventName.trim(),
				achievementText: r.achievementText?.trim() || null,
				issueDate: r.issueDate,
				expiryDate: null,
				verificationCode,
				status: 'valid'
			};
		});

		await db.insert(issuedCertificates).values(records);

		if (userId) {
			await logActivity({
				userId,
				action: 'certificates.bulk_issue',
				entity: 'issued_certificates',
				details: `Menerbitkan massal ${records.length} sertifikat`,
				event
			});
		}

		return { count: records.length };
	},

	/**
	 * Revoke a certificate
	 */
	async revokeCertificate(
		tenantId: string,
		id: string,
		reason: string,
		userId?: string,
		event?: RequestEvent
	): Promise<boolean> {
		const [cert] = await db
			.select()
			.from(issuedCertificates)
			.where(and(eq(issuedCertificates.tenantId, tenantId), eq(issuedCertificates.id, id)))
			.limit(1);

		if (!cert) return false;

		await db
			.update(issuedCertificates)
			.set({
				status: 'revoked',
				revokedReason: reason.trim(),
				updatedAt: new Date()
			})
			.where(eq(issuedCertificates.id, id));

		if (userId) {
			await logActivity({
				userId,
				action: 'certificates.revoke',
				entity: 'issued_certificates',
				details: `Mencabut sertifikat ${cert.certificateNumber}: ${reason}`,
				event
			});
		}

		return true;
	},

	/**
	 * Verify a certificate publicly by verificationCode
	 */
	async verifyPublic(code: string) {
		const cleanCode = code.trim();
		if (!cleanCode) return null;

		const [record] = await db
			.select({
				certificate: issuedCertificates,
				template: certificateTemplates
			})
			.from(issuedCertificates)
			.leftJoin(certificateTemplates, eq(issuedCertificates.templateId, certificateTemplates.id))
			.where(eq(issuedCertificates.verificationCode, cleanCode))
			.limit(1);

		return record || null;
	},

	/**
	 * Install Plugin Tables (DDL runner for Certificates)
	 */
	async installPluginTables(): Promise<void> {
		await db.execute(sql`
			CREATE TABLE IF NOT EXISTS \`certificate_templates\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`title\` varchar(255) NOT NULL,
				\`description\` text DEFAULT NULL,
				\`layout\` enum('landscape','portrait') NOT NULL DEFAULT 'landscape',
				\`theme\` varchar(50) NOT NULL DEFAULT 'classic_navy',
				\`issuer_name\` varchar(255) NOT NULL,
				\`signer_name\` varchar(255) NOT NULL,
				\`signer_title\` varchar(255) NOT NULL,
				\`signature_url\` varchar(500) DEFAULT NULL,
				\`logo_url\` varchar(500) DEFAULT NULL,
				\`credential_title\` varchar(255) NOT NULL DEFAULT 'Sertifikat Kompetensi & Apresiasi',
				\`default_template_text\` text DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_cert_templates_tenant\` (\`tenant_id\`),
				CONSTRAINT \`fk_cert_templates_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);

		await db.execute(sql`
			CREATE TABLE IF NOT EXISTS \`issued_certificates\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`template_id\` varchar(36) NOT NULL,
				\`certificate_number\` varchar(100) NOT NULL,
				\`recipient_name\` varchar(255) NOT NULL,
				\`recipient_email\` varchar(255) DEFAULT NULL,
				\`recipient_identifier\` varchar(100) DEFAULT NULL,
				\`course_or_event_name\` varchar(255) NOT NULL,
				\`achievement_text\` text DEFAULT NULL,
				\`issue_date\` date NOT NULL,
				\`expiry_date\` date DEFAULT NULL,
				\`verification_code\` varchar(64) NOT NULL,
				\`status\` enum('valid','revoked','expired') NOT NULL DEFAULT 'valid',
				\`revoked_reason\` text DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				UNIQUE KEY \`uq_issued_cert_number\` (\`certificate_number\`),
				UNIQUE KEY \`uq_issued_cert_code\` (\`verification_code\`),
				KEY \`idx_issued_certs_tenant\` (\`tenant_id\`),
				KEY \`idx_issued_certs_template\` (\`template_id\`),
				CONSTRAINT \`fk_issued_certs_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_issued_certs_template\` FOREIGN KEY (\`template_id\`) REFERENCES \`certificate_templates\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
	},

	/**
	 * Uninstall Plugin Tables
	 */
	async uninstallPluginTables(purgeData = false): Promise<void> {
		if (purgeData) {
			await db.execute(sql`DROP TABLE IF EXISTS \`issued_certificates\`;`);
			await db.execute(sql`DROP TABLE IF EXISTS \`certificate_templates\`;`);
		}
	}
};
