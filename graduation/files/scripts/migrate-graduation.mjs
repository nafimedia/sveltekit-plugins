import mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';

dotenv.config();

async function migrate() {
	const connectionUri = process.env.DATABASE_URL || 'mysql://root:@127.0.0.1:3306/sveltekit';
	const conn = await mysql.createConnection(connectionUri);

	console.log('Running Digital Graduation / SKL module database migration...');

	const statements = [
		`CREATE TABLE IF NOT EXISTS \`graduation_periods\` (
			\`id\` varchar(36) NOT NULL,
			\`tenant_id\` varchar(36) NOT NULL,
			\`title\` varchar(180) NOT NULL,
			\`academic_year\` varchar(30) NOT NULL,
			\`letter_number_prefix\` varchar(100),
			\`school_name\` varchar(200),
			\`school_address\` text,
			\`principal_name\` varchar(180),
			\`principal_nip\` varchar(60),
			\`issue_city\` varchar(100),
			\`issue_date\` date,
			\`release_at\` timestamp NOT NULL,
			\`is_active\` boolean NOT NULL DEFAULT true,
			\`is_published\` boolean NOT NULL DEFAULT false,
			\`announcement_note\` text,
			\`created_at\` timestamp NOT NULL DEFAULT (now()),
			\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
			CONSTRAINT \`graduation_periods_id\` PRIMARY KEY(\`id\`),
			CONSTRAINT \`graduation_periods_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
			INDEX \`graduation_periods_tenant_idx\` (\`tenant_id\`)
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

		`CREATE TABLE IF NOT EXISTS \`graduation_students\` (
			\`id\` varchar(36) NOT NULL,
			\`tenant_id\` varchar(36) NOT NULL,
			\`period_id\` varchar(36) NOT NULL,
			\`nisn\` varchar(20) NOT NULL,
			\`nis\` varchar(30),
			\`exam_number\` varchar(50),
			\`full_name\` varchar(200) NOT NULL,
			\`birth_place\` varchar(100),
			\`birth_date\` date NOT NULL,
			\`class_name\` varchar(60),
			\`major\` varchar(100),
			\`parent_name\` varchar(200),
			\`average_score\` double,
			\`scores_json\` json,
			\`status\` enum('passed','conditional','failed','pending') NOT NULL DEFAULT 'pending',
			\`skl_number\` varchar(100),
			\`verification_code\` varchar(40) NOT NULL,
			\`notes\` text,
			\`checked_at\` timestamp NULL,
			\`created_at\` timestamp NOT NULL DEFAULT (now()),
			\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
			CONSTRAINT \`graduation_students_id\` PRIMARY KEY(\`id\`),
			CONSTRAINT \`graduation_students_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
			CONSTRAINT \`graduation_students_period_fk\` FOREIGN KEY (\`period_id\`) REFERENCES \`graduation_periods\`(\`id\`) ON DELETE CASCADE,
			UNIQUE INDEX \`graduation_students_verify_uq\` (\`tenant_id\`, \`verification_code\`),
			UNIQUE INDEX \`graduation_students_period_nisn_uq\` (\`tenant_id\`, \`period_id\`, \`nisn\`),
			INDEX \`graduation_students_period_idx\` (\`tenant_id\`, \`period_id\`)
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
	];

	for (const stmt of statements) {
		await conn.execute(stmt);
	}

	console.log('✅ Graduation / SKL tables ready!');
	await conn.end();
}

migrate().catch((err) => {
	console.error('❌ Migration failed:', err);
	process.exit(1);
});
