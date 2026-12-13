CREATE TABLE IF NOT EXISTS `custom_forms` (
				`id` VARCHAR(36) PRIMARY KEY,
				`tenant_id` VARCHAR(36) NOT NULL,
				`author_id` VARCHAR(36) NULL COLLATE ${userCollation},
				`title` VARCHAR(255) NOT NULL,
				`slug` VARCHAR(120) NOT NULL,
				`description` TEXT NULL,
				`fields` LONGTEXT NOT NULL,
				`settings` TEXT NULL,
				`status` ENUM('draft', 'published', 'closed') NOT NULL DEFAULT 'draft',
				`response_count` INT NOT NULL DEFAULT 0,
				`created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				INDEX `idx_custom_forms_tenant` (`tenant_id`),
				INDEX `idx_custom_forms_slug` (`tenant_id`, `slug`),
				INDEX `idx_custom_forms_status` (`status`),
				CONSTRAINT `fk_custom_forms_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
				CONSTRAINT `fk_custom_forms_author` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `form_submissions` (
				`id` VARCHAR(36) PRIMARY KEY,
				`tenant_id` VARCHAR(36) NOT NULL,
				`form_id` VARCHAR(36) NOT NULL,
				`respondent_email` VARCHAR(255) NULL,
				`respondent_name` VARCHAR(255) NULL,
				`data` LONGTEXT NOT NULL,
				`ip_address` VARCHAR(100) NULL,
				`user_agent` VARCHAR(255) NULL,
				`submitted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
				INDEX `idx_form_submissions_tenant` (`tenant_id`),
				INDEX `idx_form_submissions_form` (`form_id`),
				CONSTRAINT `fk_form_submissions_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
				CONSTRAINT `fk_form_submissions_form` FOREIGN KEY (`form_id`) REFERENCES `custom_forms` (`id`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `custom_forms` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`author_id` varchar(36),
				`title` varchar(255) NOT NULL,
				`slug` varchar(120) NOT NULL,
				`description` text,
				`fields` text NOT NULL,
				`settings` text,
				`status` enum('draft','published','closed') NOT NULL DEFAULT 'draft',
				`response_count` int NOT NULL DEFAULT 0,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `custom_forms_tenant_id_fk` (`tenant_id`),
				KEY `custom_forms_author_id_fk` (`author_id`),
				CONSTRAINT `custom_forms_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
				CONSTRAINT `custom_forms_author_id_fk` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `form_submissions` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`form_id` varchar(36) NOT NULL,
				`respondent_email` varchar(255),
				`respondent_name` varchar(255),
				`data` text NOT NULL,
				`ip_address` varchar(100),
				`user_agent` varchar(255),
				`submitted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `form_submissions_tenant_id_fk` (`tenant_id`),
				KEY `form_submissions_form_id_fk` (`form_id`),
				CONSTRAINT `form_submissions_tenant_id_fk` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
				CONSTRAINT `form_submissions_form_id_fk` FOREIGN KEY (`form_id`) REFERENCES `custom_forms` (`id`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;