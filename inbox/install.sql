CREATE TABLE IF NOT EXISTS `contact_inquiries` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`name` varchar(255) NOT NULL,
				`email` varchar(255) NOT NULL,
				`phone` varchar(50) DEFAULT NULL,
				`company` varchar(255) DEFAULT NULL,
				`subject` varchar(255) NOT NULL,
				`message` text NOT NULL,
				`status` enum('new','read','replied','archived','spam') NOT NULL DEFAULT 'new',
				`admin_notes` text DEFAULT NULL,
				`ip_address` varchar(100) DEFAULT NULL,
				`user_agent` varchar(500) DEFAULT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_contact_inquiries_tenant` (`tenant_id`),
				CONSTRAINT `fk_contact_inquiries_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;