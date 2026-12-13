import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const connectionUri = process.env.DATABASE_URL || 'mysql://root:@localhost:3306/sveltekit';

async function migrate() {
	const pool = await mysql.createPool(connectionUri);
	const conn = await pool.getConnection();

	console.log('Connecting to MySQL and creating tables for Form Builder...');

	try {
		// 1. Check user collation
		const [userCol] = await conn.query("SHOW FULL COLUMNS FROM `users` LIKE 'id'");
		const userCollation = userCol[0]?.Collation || 'utf8mb4_unicode_ci';
		console.log('Detected users.id collation:', userCollation);

		// 2. Create custom_forms
		await conn.query(`
			CREATE TABLE IF NOT EXISTS \`custom_forms\` (
				\`id\` VARCHAR(36) PRIMARY KEY,
				\`tenant_id\` VARCHAR(36) NOT NULL,
				\`author_id\` VARCHAR(36) NULL COLLATE ${userCollation},
				\`title\` VARCHAR(255) NOT NULL,
				\`slug\` VARCHAR(120) NOT NULL,
				\`description\` TEXT NULL,
				\`fields\` LONGTEXT NOT NULL,
				\`settings\` TEXT NULL,
				\`status\` ENUM('draft', 'published', 'closed') NOT NULL DEFAULT 'draft',
				\`response_count\` INT NOT NULL DEFAULT 0,
				\`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
				\`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				INDEX \`idx_custom_forms_tenant\` (\`tenant_id\`),
				INDEX \`idx_custom_forms_slug\` (\`tenant_id\`, \`slug\`),
				INDEX \`idx_custom_forms_status\` (\`status\`),
				CONSTRAINT \`fk_custom_forms_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_custom_forms_author\` FOREIGN KEY (\`author_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('✅ custom_forms created or already exists.');

		// 3. Create form_submissions
		await conn.query(`
			CREATE TABLE IF NOT EXISTS \`form_submissions\` (
				\`id\` VARCHAR(36) PRIMARY KEY,
				\`tenant_id\` VARCHAR(36) NOT NULL,
				\`form_id\` VARCHAR(36) NOT NULL,
				\`respondent_email\` VARCHAR(255) NULL,
				\`respondent_name\` VARCHAR(255) NULL,
				\`data\` LONGTEXT NOT NULL,
				\`ip_address\` VARCHAR(100) NULL,
				\`user_agent\` VARCHAR(255) NULL,
				\`submitted_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
				INDEX \`idx_form_submissions_tenant\` (\`tenant_id\`),
				INDEX \`idx_form_submissions_form\` (\`form_id\`),
				CONSTRAINT \`fk_form_submissions_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE,
				CONSTRAINT \`fk_form_submissions_form\` FOREIGN KEY (\`form_id\`) REFERENCES \`custom_forms\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('✅ form_submissions created or already exists.');

		console.log('Migration completed successfully!');
	} catch (err) {
		console.error('Migration failed:', err);
		process.exit(1);
	} finally {
		conn.release();
		await pool.end();
	}
}

migrate();
