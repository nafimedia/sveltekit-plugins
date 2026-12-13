import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const connectionUri = process.env.DATABASE_URL || 'mysql://root:@localhost:3306/sveltekit';

async function migrate() {
	const pool = await mysql.createPool(connectionUri);
	const conn = await pool.getConnection();

	console.log('Connecting to MySQL and creating tables for Web Analytics...');

	try {
		await conn.query(`
			CREATE TABLE IF NOT EXISTS \`analytics_pageviews\` (
				\`id\` VARCHAR(36) PRIMARY KEY,
				\`tenant_id\` VARCHAR(36) NOT NULL,
				\`path\` VARCHAR(255) NOT NULL,
				\`title\` VARCHAR(255) NULL,
				\`referrer\` VARCHAR(500) NULL,
				\`referrer_domain\` VARCHAR(120) NULL,
				\`referrer_type\` ENUM('direct', 'search', 'social', 'internal', 'external') NOT NULL DEFAULT 'direct',
				\`visitor_hash\` VARCHAR(32) NOT NULL,
				\`browser\` VARCHAR(50) NULL,
				\`os\` VARCHAR(50) NULL,
				\`device\` ENUM('desktop', 'mobile', 'tablet') NOT NULL DEFAULT 'desktop',
				\`country\` VARCHAR(50) NULL DEFAULT 'ID',
				\`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
				INDEX \`idx_analytics_tenant_date\` (\`tenant_id\`, \`created_at\`),
				INDEX \`idx_analytics_tenant_path\` (\`tenant_id\`, \`path\`),
				INDEX \`idx_analytics_tenant_referrer\` (\`tenant_id\`, \`referrer_domain\`),
				INDEX \`idx_analytics_visitor\` (\`tenant_id\`, \`visitor_hash\`, \`created_at\`),
				CONSTRAINT \`fk_analytics_tenant\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\` (\`id\`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
		`);
		console.log('✅ analytics_pageviews created or already exists.');
	} catch (err) {
		console.error('❌ Migration failed:', err);
		process.exit(1);
	} finally {
		conn.release();
		await pool.end();
	}
}

migrate();
