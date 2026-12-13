CREATE TABLE IF NOT EXISTS `newsletter_subscribers` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`email` varchar(255) NOT NULL,
				`name` varchar(255) DEFAULT NULL,
				`status` enum('active','unsubscribed') NOT NULL DEFAULT 'active',
				`source` varchar(100) NOT NULL DEFAULT 'website_widget',
				`ip_address` varchar(100) DEFAULT NULL,
				`subscribed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`unsubscribed_at` timestamp NULL DEFAULT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_newsletter_subscribers_tenant` (`tenant_id`),
				CONSTRAINT `fk_newsletter_subscribers_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `newsletter_broadcasts` (
				`id` varchar(36) NOT NULL,
				`tenant_id` varchar(36) NOT NULL,
				`author_id` varchar(36) DEFAULT NULL,
				`subject` varchar(255) NOT NULL,
				`content` text NOT NULL,
				`status` enum('draft','sent') NOT NULL DEFAULT 'draft',
				`recipients_count` int NOT NULL DEFAULT 0,
				`sent_at` timestamp NULL DEFAULT NULL,
				`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
				`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
				PRIMARY KEY (`id`),
				KEY `idx_newsletter_broadcasts_tenant` (`tenant_id`),
				KEY `idx_newsletter_broadcasts_author` (`author_id`),
				CONSTRAINT `fk_newsletter_broadcasts_tenant` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
				CONSTRAINT `fk_newsletter_broadcasts_author` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
			) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;