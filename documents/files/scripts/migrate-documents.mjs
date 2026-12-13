import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const connectionUri = process.env.DATABASE_URL || 'mysql://root:@127.0.0.1:3306/sveltekit';

async function migrate() {
	const pool = await mysql.createPool(connectionUri);
	const conn = await pool.getConnection();

	console.log('Connecting to MySQL and creating standalone Documents tables...');

	try {
		await conn.query(`
			CREATE TABLE IF NOT EXISTS \`document_categories\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`name\` varchar(150) NOT NULL,
				\`slug\` varchar(100) NOT NULL,
				\`description\` text DEFAULT NULL,
				\`icon\` varchar(50) NOT NULL DEFAULT 'BookOpen',
				\`display_order\` int NOT NULL DEFAULT 0,
				\`is_public\` tinyint(1) NOT NULL DEFAULT 1,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_doc_cats_tenant\` (\`tenant_id\`),
				KEY \`idx_doc_cats_slug\` (\`tenant_id\`, \`slug\`),
				CONSTRAINT \`fk_doc_cats_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('✅ document_categories ready.');

		await conn.query(`
			CREATE TABLE IF NOT EXISTS \`documents\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`category_id\` varchar(36) DEFAULT NULL,
				\`title\` varchar(255) NOT NULL,
				\`cover_subtitle\` varchar(255) DEFAULT NULL,
				\`document_number\` varchar(100) DEFAULT NULL,
				\`version\` varchar(20) NOT NULL DEFAULT 'v1.0',
				\`status\` enum('draft','under_review','effective','archived') NOT NULL DEFAULT 'effective',
				\`access_level\` enum('public','internal','restricted') NOT NULL DEFAULT 'public',
				\`content\` longtext DEFAULT NULL,
				\`author_department\` varchar(150) NOT NULL DEFAULT 'Bagian Administrasi',
				\`author_role\` varchar(100) DEFAULT 'Kepala Bagian',
				\`author_name\` varchar(150) DEFAULT NULL,
				\`author_npp\` varchar(100) DEFAULT NULL,
				\`approved_by\` varchar(150) DEFAULT NULL,
				\`approver_role\` varchar(100) DEFAULT 'Pimpinan',
				\`approver_nip\` varchar(100) DEFAULT NULL,
				\`effective_date\` timestamp NULL DEFAULT NULL,
				\`review_cycle_months\` int NOT NULL DEFAULT 12,
				\`file_url\` varchar(500) DEFAULT NULL,
				\`file_size\` varchar(50) DEFAULT NULL,
				\`file_type\` varchar(20) NOT NULL DEFAULT 'PDF',
				\`download_count\` int NOT NULL DEFAULT 0,
				\`changelog\` text DEFAULT NULL,
				\`tags\` json DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_documents_tenant\` (\`tenant_id\`),
				KEY \`idx_documents_status\` (\`status\`),
				KEY \`idx_documents_access\` (\`access_level\`),
				CONSTRAINT \`fk_documents_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_documents_category\` FOREIGN KEY (\`category_id\`) REFERENCES \`document_categories\` (\`id\`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('✅ documents ready.');

		await conn.query(`
			CREATE TABLE IF NOT EXISTS \`document_audit_logs\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`document_id\` varchar(36) NOT NULL,
				\`user_id\` varchar(36) DEFAULT NULL,
				\`action\` enum('view','download','create','update_version','archive') NOT NULL DEFAULT 'view',
				\`ip_address\` varchar(45) DEFAULT NULL,
				\`user_agent\` text DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_doc_audit_tenant\` (\`tenant_id\`),
				KEY \`idx_doc_audit_doc\` (\`document_id\`),
				CONSTRAINT \`fk_doc_audit_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_doc_audit_document\` FOREIGN KEY (\`document_id\`) REFERENCES \`documents\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('✅ document_audit_logs ready.');

		const [docCatCount] = await conn.query(
			'SELECT COUNT(*) as count FROM `document_categories` WHERE `tenant_id` = ?',
			['tenant-default']
		);
		if (docCatCount[0]?.count === 0) {
			const defaultDocCats = [
				{
					name: 'Peraturan & SK Resmi',
					slug: 'peraturan-sk',
					desc: 'Surat Keputusan resmi, peraturan lembaga/sekolah, dan ketetapan akademik.',
					icon: 'ShieldCheck',
					order: 1
				},
				{
					name: 'Kalender & Kurikulum',
					slug: 'kalender-kurikulum',
					desc: 'Kalender akademik tahunan, jadwal ujian, dan silabus pembelajaran.',
					icon: 'Compass',
					order: 2
				},
				{
					name: 'Standar Operasional Prosedur (SOP)',
					slug: 'sop-operasional',
					desc: 'SOP administrasi, tata tertib siswa, dan prosedur layanan sekolah.',
					icon: 'FileCheck',
					order: 3
				},
				{
					name: 'Panduan & Formulir Unduhan',
					slug: 'panduan-unduhan',
					desc: 'Brosur informasi, buku panduan siswa/orang tua, dan berkas formulir.',
					icon: 'BookOpen',
					order: 4
				}
			];

			for (const c of defaultDocCats) {
				await conn.query(
					'INSERT INTO `document_categories` (`id`, `tenant_id`, `name`, `slug`, `description`, `icon`, `display_order`) VALUES (?, ?, ?, ?, ?, ?, ?)',
					[crypto.randomUUID(), 'tenant-default', c.name, c.slug, c.desc, c.icon, c.order]
				);
			}
			console.log('✅ Default document categories seeded.');
		}

		console.log('Documents migration completed successfully!');
	} catch (err) {
		console.error('Migration failed:', err);
		process.exit(1);
	} finally {
		conn.release();
		await pool.end();
	}
}

migrate();
