import mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';

dotenv.config();

async function migrate() {
	const connectionUri = process.env.DATABASE_URL || 'mysql://root:@127.0.0.1:3306/sveltekit';
	const conn = await mysql.createConnection(connectionUri);

	console.log('Running Digital Library module database migration...');

	const statements = [
		`CREATE TABLE IF NOT EXISTS \`library_books\` (
			\`id\` varchar(36) NOT NULL,
			\`tenant_id\` varchar(36) NOT NULL,
			\`book_code\` varchar(40) NOT NULL,
			\`isbn\` varchar(40),
			\`title\` varchar(255) NOT NULL,
			\`author\` varchar(200) NOT NULL,
			\`publisher\` varchar(180),
			\`publish_year\` int,
			\`category\` varchar(100) NOT NULL,
			\`book_type\` enum('physical','ebook','both') NOT NULL DEFAULT 'physical',
			\`shelf_location\` varchar(100),
			\`total_copies\` int NOT NULL DEFAULT 1,
			\`available_copies\` int NOT NULL DEFAULT 1,
			\`cover_url\` varchar(500),
			\`ebook_url\` varchar(500),
			\`description\` text,
			\`view_count\` int NOT NULL DEFAULT 0,
			\`is_public\` boolean NOT NULL DEFAULT true,
			\`created_at\` timestamp NOT NULL DEFAULT (now()),
			\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
			CONSTRAINT \`library_books_id\` PRIMARY KEY(\`id\`),
			CONSTRAINT \`library_books_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
			UNIQUE INDEX \`library_books_code_uq\` (\`tenant_id\`, \`book_code\`),
			INDEX \`library_books_cat_idx\` (\`tenant_id\`, \`category\`)
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

		`CREATE TABLE IF NOT EXISTS \`library_loans\` (
			\`id\` varchar(36) NOT NULL,
			\`tenant_id\` varchar(36) NOT NULL,
			\`book_id\` varchar(36) NOT NULL,
			\`loan_code\` varchar(40) NOT NULL,
			\`borrower_name\` varchar(200) NOT NULL,
			\`borrower_identifier\` varchar(50),
			\`borrower_class\` varchar(80),
			\`borrower_phone\` varchar(30),
			\`borrowed_at\` date NOT NULL,
			\`due_date\` date NOT NULL,
			\`returned_at\` date,
			\`status\` enum('borrowed','returned','lost') NOT NULL DEFAULT 'borrowed',
			\`notes\` text,
			\`handled_by\` varchar(36),
			\`created_at\` timestamp NOT NULL DEFAULT (now()),
			\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
			CONSTRAINT \`library_loans_id\` PRIMARY KEY(\`id\`),
			CONSTRAINT \`library_loans_tenant_fk\` FOREIGN KEY (\`tenant_id\`) REFERENCES \`tenants\`(\`id\`) ON DELETE CASCADE,
			CONSTRAINT \`library_loans_book_fk\` FOREIGN KEY (\`book_id\`) REFERENCES \`library_books\`(\`id\`) ON DELETE CASCADE,
			UNIQUE INDEX \`library_loans_code_uq\` (\`tenant_id\`, \`loan_code\`),
			INDEX \`library_loans_status_idx\` (\`tenant_id\`, \`status\`),
			INDEX \`library_loans_book_idx\` (\`tenant_id\`, \`book_id\`)
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
	];

	for (const stmt of statements) {
		await conn.execute(stmt);
	}

	console.log('✅ Digital Library tables ready!');
	await conn.end();
}

migrate().catch((err) => {
	console.error('❌ Migration failed:', err);
	process.exit(1);
});
