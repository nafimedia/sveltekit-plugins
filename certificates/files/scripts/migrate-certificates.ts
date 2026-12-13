import mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionUri = process.env.DATABASE_URL || 'mysql://root:@127.0.0.1:3306/sveltekit';

async function migrate() {
	const connection = await mysql.createConnection(connectionUri);
	try {
		console.log('Connecting to MySQL and ensuring certificate tables exist...');

		await connection.query(`
			CREATE TABLE IF NOT EXISTS \`certificate_templates\` (
				\`id\` varchar(36) NOT NULL,
				\`tenant_id\` varchar(36) NOT NULL,
				\`title\` varchar(255) NOT NULL,
				\`description\` text DEFAULT NULL,
				\`layout\` enum('landscape','portrait') NOT NULL DEFAULT 'landscape',
				\`theme\` varchar(50) NOT NULL DEFAULT 'classic_navy',
				\`issuer_name\` varchar(255) NOT NULL,
				\`logo_url\` text DEFAULT NULL,
				\`signer_name\` varchar(255) NOT NULL,
				\`signer_title\` varchar(255) NOT NULL,
				\`signer_id_number\` varchar(100) DEFAULT NULL,
				\`signature_url\` text DEFAULT NULL,
				\`enable_second_signer\` tinyint(1) NOT NULL DEFAULT 0,
				\`second_signer_name\` varchar(255) DEFAULT NULL,
				\`second_signer_title\` varchar(255) DEFAULT NULL,
				\`second_signer_id_number\` varchar(100) DEFAULT NULL,
				\`second_signature_url\` text DEFAULT NULL,
				\`stamp_url\` text DEFAULT NULL,
				\`credential_title\` varchar(255) NOT NULL DEFAULT 'Sertifikat Kompetensi & Apresiasi',
				\`default_template_text\` text DEFAULT NULL,
				\`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (\`id\`),
				KEY \`idx_cert_templates_tenant\` (\`tenant_id\`),
				CONSTRAINT \`fk_cert_templates_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);

		console.log('✅ certificate_templates table ready.');

		// Ensure new columns exist in certificate_templates
		const [columns] = await connection.query<mysql.RowDataPacket[]>(
			`SHOW COLUMNS FROM certificate_templates`
		);
		const colNames = columns.map((c) => String(c.Field));

		if (!colNames.includes('signer_id_number')) {
			await connection.query(`ALTER TABLE certificate_templates ADD COLUMN signer_id_number varchar(100) DEFAULT NULL AFTER signer_title`);
			console.log('✅ Added signer_id_number column');
		}
		if (!colNames.includes('enable_second_signer')) {
			await connection.query(`ALTER TABLE certificate_templates ADD COLUMN enable_second_signer tinyint(1) NOT NULL DEFAULT 0 AFTER signature_url`);
			console.log('✅ Added enable_second_signer column');
		}
		if (!colNames.includes('second_signer_name')) {
			await connection.query(`ALTER TABLE certificate_templates ADD COLUMN second_signer_name varchar(255) DEFAULT NULL AFTER enable_second_signer`);
			console.log('✅ Added second_signer_name column');
		}
		if (!colNames.includes('second_signer_title')) {
			await connection.query(`ALTER TABLE certificate_templates ADD COLUMN second_signer_title varchar(255) DEFAULT NULL AFTER second_signer_name`);
			console.log('✅ Added second_signer_title column');
		}
		if (!colNames.includes('second_signer_id_number')) {
			await connection.query(`ALTER TABLE certificate_templates ADD COLUMN second_signer_id_number varchar(100) DEFAULT NULL AFTER second_signer_title`);
			console.log('✅ Added second_signer_id_number column');
		}
		if (!colNames.includes('second_signature_url')) {
			await connection.query(`ALTER TABLE certificate_templates ADD COLUMN second_signature_url text DEFAULT NULL AFTER second_signer_id_number`);
			console.log('✅ Added second_signature_url column');
		}
		if (!colNames.includes('stamp_url')) {
			await connection.query(`ALTER TABLE certificate_templates ADD COLUMN stamp_url text DEFAULT NULL AFTER second_signature_url`);
			console.log('✅ Added stamp_url column');
		}
		await connection.query(`ALTER TABLE certificate_templates MODIFY COLUMN signature_url text DEFAULT NULL`);
		await connection.query(`ALTER TABLE certificate_templates MODIFY COLUMN logo_url text DEFAULT NULL`);

		await connection.query(`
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

		console.log('✅ issued_certificates table ready.');



		// Register in system_modules if not present
		const [existingMod] = await connection.query<mysql.RowDataPacket[]>(
			'SELECT slug FROM system_modules WHERE slug = ?',
			['certificates']
		);

		if (existingMod.length === 0) {
			const modId = 'mod-certificates';
			await connection.query(
				`
				INSERT INTO system_modules (
					id, slug, name, description, version, icon, route, is_core, is_enabled, is_addon, install_status, \`order\`
				) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			`,
				[
					modId,
					'certificates',
					'Generator & Verifikasi Sertifikat',
					'Desain template sertifikat, penerbitan massal dokumen kelulusan, dan halaman verifikasi keaslian via QR Code.',
					'1.0.0',
					'Award',
					'/certificates',
					0,
					1,
					1,
					'installed',
					21
				]
			);
			console.log('✅ Certificates module registered in system_modules.');
		}

		console.log('🎉 Migration completed successfully!');
	} catch (error) {
		console.error('❌ Migration failed:', error);
	} finally {
		await connection.end();
	}
}

migrate();
