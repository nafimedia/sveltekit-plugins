import mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';

dotenv.config();

async function migrate() {
	const connectionUri = process.env.DATABASE_URL || 'mysql://root:@127.0.0.1:3306/sveltekit';
	const conn = await mysql.createConnection(connectionUri);

	console.log('Running PPDB / SPMB Online module database migration...');

	const statements = [
		`CREATE TABLE IF NOT EXISTS \`ppdb_waves\` (
			\`id\` varchar(36) NOT NULL,
			\`tenant_id\` varchar(36) NOT NULL,
			\`name\` varchar(150) NOT NULL,
			\`academic_year\` varchar(30) NOT NULL,
			\`tracks_json\` json NOT NULL,
			\`programs_json\` json NOT NULL,
			\`quota\` int NOT NULL DEFAULT 100,
			\`start_date\` date NOT NULL,
			\`end_date\` date NOT NULL,
			\`is_active\` boolean NOT NULL DEFAULT true,
			\`announcement_open\` boolean NOT NULL DEFAULT false,
			\`notes\` text,
			\`created_at\` timestamp NOT NULL DEFAULT (now()),
			\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
			CONSTRAINT \`ppdb_waves_id\` PRIMARY KEY(\`id\`),
			CONSTRAINT \`ppdb_waves_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
			INDEX \`ppdb_waves_tenant_idx\` (\`tenant_id\`)
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

		`CREATE TABLE IF NOT EXISTS \`ppdb_applicants\` (
			\`id\` varchar(36) NOT NULL,
			\`tenant_id\` varchar(36) NOT NULL,
			\`wave_id\` varchar(36) NOT NULL,
			\`registration_number\` varchar(30) NOT NULL,
			\`track\` varchar(50) NOT NULL,
			\`program\` varchar(100) NOT NULL,
			\`full_name\` varchar(200) NOT NULL,
			\`nisn\` varchar(20) NOT NULL,
			\`nik\` varchar(20),
			\`gender\` enum('L','P') NOT NULL DEFAULT 'L',
			\`birth_place\` varchar(100),
			\`birth_date\` date,
			\`origin_school\` varchar(200),
			\`average_score\` double,
			\`parent_name\` varchar(200) NOT NULL,
			\`parent_phone\` varchar(30) NOT NULL,
			\`email\` varchar(150),
			\`address\` text NOT NULL,
			\`status\` enum('submitted','verified','accepted','waitlisted','rejected') NOT NULL DEFAULT 'submitted',
			\`reviewer_notes\` text,
			\`verified_by\` varchar(36),
			\`verified_at\` timestamp NULL,
			\`created_at\` timestamp NOT NULL DEFAULT (now()),
			\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
			CONSTRAINT \`ppdb_applicants_id\` PRIMARY KEY(\`id\`),
			CONSTRAINT \`ppdb_applicants_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
			CONSTRAINT \`ppdb_applicants_wave_fk\` FOREIGN KEY (\`wave_id\`) REFERENCES \`ppdb_waves\`(\`id\`) ON DELETE CASCADE,
			UNIQUE INDEX \`ppdb_applicants_reg_num_uq\` (\`tenant_id\`, \`registration_number\`),
			INDEX \`ppdb_applicants_wave_idx\` (\`tenant_id\`, \`wave_id\`),
			INDEX \`ppdb_applicants_nisn_idx\` (\`tenant_id\`, \`nisn\`)
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

		`CREATE TABLE IF NOT EXISTS \`ppdb_documents\` (
			\`id\` varchar(36) NOT NULL,
			\`tenant_id\` varchar(36) NOT NULL,
			\`applicant_id\` varchar(36) NOT NULL,
			\`doc_type\` enum('kk','akta','rapor','ijazah','foto','sertifikat') NOT NULL,
			\`file_name\` varchar(255) NOT NULL,
			\`file_url\` varchar(500) NOT NULL,
			\`mime_type\` varchar(100),
			\`file_size\` int NOT NULL DEFAULT 0,
			\`verification_status\` enum('pending','valid','invalid') NOT NULL DEFAULT 'pending',
			\`notes\` text,
			\`created_at\` timestamp NOT NULL DEFAULT (now()),
			CONSTRAINT \`ppdb_documents_id\` PRIMARY KEY(\`id\`),
			CONSTRAINT \`ppdb_documents_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
			CONSTRAINT \`ppdb_documents_applicant_fk\` FOREIGN KEY (\`applicant_id\`) REFERENCES \`ppdb_applicants\`(\`id\`) ON DELETE CASCADE,
			INDEX \`ppdb_documents_applicant_idx\` (\`tenant_id\`, \`applicant_id\`)
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
	];

	for (const stmt of statements) {
		await conn.execute(stmt);
	}

	console.log('✅ PPDB tables ready!');
	await conn.end();
}

migrate().catch((err) => {
	console.error('❌ Migration failed:', err);
	process.exit(1);
});
