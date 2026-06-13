CREATE TABLE `assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`ticket_id` text,
	`customer_system_id` text,
	`engineer_id` text NOT NULL,
	`assigned_by` text,
	`assignment_type` text NOT NULL,
	`scheduled_date` text,
	`started_at` text,
	`completed_at` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`work_done` text,
	`difficulties` text,
	`recommendations` text,
	`submitted_at` text,
	`synced_at` text,
	`archive_tags` text DEFAULT '[]' NOT NULL,
	`classification_metadata` text DEFAULT '{}' NOT NULL,
	`archiving_freshness_at` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`customer_system_id`) REFERENCES `customer_systems`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`engineer_id`) REFERENCES `engineers`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_assignments_ticket_id` ON `assignments` (`ticket_id`);--> statement-breakpoint
CREATE INDEX `idx_assignments_engineer_id` ON `assignments` (`engineer_id`);--> statement-breakpoint
CREATE INDEX `idx_assignments_status` ON `assignments` (`status`);--> statement-breakpoint
CREATE INDEX `idx_assignments_scheduled_date` ON `assignments` (`scheduled_date`);--> statement-breakpoint
CREATE TABLE `attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`ticket_id` text,
	`assignment_id` text,
	`attachable_type` text,
	`attachable_id` text,
	`file_url` text,
	`file_path` text,
	`file_type` text,
	`original_name` text,
	`file_size` integer,
	`description` text,
	`uploaded_by` text,
	`normalized_tags` text DEFAULT '[]' NOT NULL,
	`classification_metadata` text DEFAULT '{}' NOT NULL,
	`content_source` text DEFAULT 'uploaded' NOT NULL,
	`verification_state` text DEFAULT 'needs_review' NOT NULL,
	`review_state` text DEFAULT 'pending' NOT NULL,
	`confidence_level` text DEFAULT 'medium' NOT NULL,
	`confidence_score` real DEFAULT 0.5 NOT NULL,
	`dedupe_signature` text,
	`duplicate_of` text,
	`quality_score` real DEFAULT 0.5 NOT NULL,
	`freshness_score` real DEFAULT 0.5 NOT NULL,
	`related_resolution_type` text,
	`last_enriched_at` text DEFAULT (datetime('now')) NOT NULL,
	`uploaded_at` text DEFAULT (datetime('now')) NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_attachments_ticket_id` ON `attachments` (`ticket_id`);--> statement-breakpoint
CREATE INDEX `idx_attachments_assignment_id` ON `attachments` (`assignment_id`);--> statement-breakpoint
CREATE INDEX `idx_attachments_dedupe_signature` ON `attachments` (`dedupe_signature`);--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`action` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text,
	`details` text DEFAULT '{}' NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `brands` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category_id` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `product_categories`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_brands_name_category` ON `brands` (`name`,`category_id`);--> statement-breakpoint
CREATE INDEX `idx_brands_category_id` ON `brands` (`category_id`);--> statement-breakpoint
CREATE TABLE `customer_systems` (
	`id` text PRIMARY KEY NOT NULL,
	`customer_id` text NOT NULL,
	`system_name` text NOT NULL,
	`installation_date` text,
	`status` text DEFAULT 'active' NOT NULL,
	`notes` text,
	`normalized_system_name` text,
	`created_by` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_customer_systems_customer_name` ON `customer_systems` (`customer_id`,`system_name`);--> statement-breakpoint
CREATE INDEX `idx_customer_systems_customer_id` ON `customer_systems` (`customer_id`);--> statement-breakpoint
CREATE INDEX `idx_customer_systems_normalized_system_name` ON `customer_systems` (`normalized_system_name`);--> statement-breakpoint
CREATE TABLE `customers` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`governorate` text,
	`city` text,
	`address` text,
	`location_coordinates` text,
	`notes` text,
	`normalized_name` text,
	`created_by` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `customers_phone_unique` ON `customers` (`phone`);--> statement-breakpoint
CREATE INDEX `idx_customers_phone` ON `customers` (`phone`);--> statement-breakpoint
CREATE INDEX `idx_customers_name` ON `customers` (`name`);--> statement-breakpoint
CREATE INDEX `idx_customers_normalized_name` ON `customers` (`normalized_name`);--> statement-breakpoint
CREATE TABLE `engineers` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`phone` text,
	`whatsapp` text,
	`email` text,
	`governorate` text,
	`city` text,
	`specialization` text,
	`type` text DEFAULT 'internal' NOT NULL,
	`availability_status` text DEFAULT 'available' NOT NULL,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_engineers_availability_status` ON `engineers` (`availability_status`);--> statement-breakpoint
CREATE INDEX `idx_engineers_governorate` ON `engineers` (`governorate`);--> statement-breakpoint
CREATE TABLE `error_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text,
	`code` text NOT NULL,
	`category` text NOT NULL,
	`description` text,
	`common_causes` text,
	`recommended_solution` text,
	`occurrences_count` integer DEFAULT 0 NOT NULL,
	`normalized_code` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_error_codes_product_code` ON `error_codes` (`product_id`,`code`);--> statement-breakpoint
CREATE INDEX `idx_error_codes_product_id` ON `error_codes` (`product_id`);--> statement-breakpoint
CREATE INDEX `idx_error_codes_code` ON `error_codes` (`code`);--> statement-breakpoint
CREATE INDEX `idx_error_codes_category` ON `error_codes` (`category`);--> statement-breakpoint
CREATE INDEX `idx_error_codes_normalized_code` ON `error_codes` (`normalized_code`);--> statement-breakpoint
CREATE TABLE `error_intelligence_alerts` (
	`id` text PRIMARY KEY NOT NULL,
	`rule_type` text NOT NULL,
	`severity` text DEFAULT 'medium' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`title` text NOT NULL,
	`summary` text NOT NULL,
	`dedupe_key` text NOT NULL,
	`trigger_count` integer DEFAULT 1 NOT NULL,
	`recommendation_context` text DEFAULT '{}' NOT NULL,
	`related_event_id` text,
	`related_ticket_id` text,
	`related_assignment_id` text,
	`related_knowledge_base_id` text,
	`related_customer_id` text,
	`related_customer_system_id` text,
	`related_product_id` text,
	`related_error_code_text` text,
	`first_detected_at` text DEFAULT (datetime('now')) NOT NULL,
	`last_detected_at` text DEFAULT (datetime('now')) NOT NULL,
	`acknowledged_at` text,
	`resolved_at` text,
	`created_by` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`related_event_id`) REFERENCES `error_intelligence_events`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`related_ticket_id`) REFERENCES `tickets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`related_assignment_id`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`related_knowledge_base_id`) REFERENCES `knowledge_base`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`related_customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`related_customer_system_id`) REFERENCES `customer_systems`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`related_product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `error_intelligence_alerts_dedupe_key_unique` ON `error_intelligence_alerts` (`dedupe_key`);--> statement-breakpoint
CREATE INDEX `idx_error_intelligence_alerts_status_severity_detected` ON `error_intelligence_alerts` (`status`,`severity`,`last_detected_at`);--> statement-breakpoint
CREATE INDEX `idx_error_intelligence_alerts_rule_detected` ON `error_intelligence_alerts` (`rule_type`,`last_detected_at`);--> statement-breakpoint
CREATE TABLE `error_intelligence_events` (
	`id` text PRIMARY KEY NOT NULL,
	`classification` text NOT NULL,
	`severity` text DEFAULT 'medium' NOT NULL,
	`source` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`message` text NOT NULL,
	`normalized_error_signature` text NOT NULL,
	`details` text DEFAULT '{}' NOT NULL,
	`action_hint` text,
	`source_ref_id` text,
	`customer_id` text,
	`customer_system_id` text,
	`ticket_id` text,
	`assignment_id` text,
	`attachment_id` text,
	`knowledge_base_id` text,
	`product_id` text,
	`error_code_id` text,
	`error_code_text` text,
	`occurred_at` text DEFAULT (datetime('now')) NOT NULL,
	`resolved_at` text,
	`created_by` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`customer_system_id`) REFERENCES `customer_systems`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`attachment_id`) REFERENCES `attachments`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`knowledge_base_id`) REFERENCES `knowledge_base`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`error_code_id`) REFERENCES `error_codes`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_error_intelligence_events_occurred_at` ON `error_intelligence_events` (`occurred_at`);--> statement-breakpoint
CREATE INDEX `idx_error_intelligence_events_classification_occurred` ON `error_intelligence_events` (`classification`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `idx_error_intelligence_events_signature_system_occurred` ON `error_intelligence_events` (`customer_system_id`,`normalized_error_signature`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `idx_error_intelligence_events_product_error_occurred` ON `error_intelligence_events` (`product_id`,`error_code_text`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `idx_error_intelligence_events_ticket_signature_occurred` ON `error_intelligence_events` (`ticket_id`,`normalized_error_signature`,`occurred_at`);--> statement-breakpoint
CREATE TABLE `knowledge_base` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`issue_description` text,
	`solution_steps` text,
	`product_id` text,
	`error_code_text` text,
	`search_keywords` text,
	`source` text DEFAULT 'manual' NOT NULL,
	`linked_ticket_ids` text DEFAULT '[]' NOT NULL,
	`success_count` integer DEFAULT 0 NOT NULL,
	`fail_count` integer DEFAULT 0 NOT NULL,
	`partial_count` integer DEFAULT 0 NOT NULL,
	`partial_fail_count` integer DEFAULT 0 NOT NULL,
	`effectiveness_rate` real DEFAULT 0 NOT NULL,
	`created_by` text,
	`normalized_tags` text DEFAULT '[]' NOT NULL,
	`classification_metadata` text DEFAULT '{}' NOT NULL,
	`content_source` text DEFAULT 'manual' NOT NULL,
	`derived_resolution_type` text,
	`verification_state` text DEFAULT 'needs_review' NOT NULL,
	`review_state` text DEFAULT 'pending' NOT NULL,
	`confidence_level` text DEFAULT 'medium' NOT NULL,
	`confidence_score` real DEFAULT 0.5 NOT NULL,
	`dedupe_signature` text,
	`duplicate_of` text,
	`quality_score` real DEFAULT 0.5 NOT NULL,
	`freshness_score` real DEFAULT 0.5 NOT NULL,
	`last_enriched_at` text DEFAULT (datetime('now')) NOT NULL,
	`last_reviewed_at` text,
	`lifecycle_state` text DEFAULT 'draft' NOT NULL,
	`usage_count_total` integer DEFAULT 0 NOT NULL,
	`last_used_at` text,
	`last_success_at` text,
	`last_failure_at` text,
	`duplicate_similarity_score` real DEFAULT 0 NOT NULL,
	`conflict_flag` integer DEFAULT 0 NOT NULL,
	`quality_score_v2` real DEFAULT 0.5 NOT NULL,
	`decline_score` real DEFAULT 0 NOT NULL,
	`review_priority` integer DEFAULT 0 NOT NULL,
	`needs_human_review` integer DEFAULT 0 NOT NULL,
	`review_notes` text,
	`archived_at` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`duplicate_of`) REFERENCES `knowledge_base`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_product_id` ON `knowledge_base` (`product_id`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_error_code_text` ON `knowledge_base` (`error_code_text`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_search_keywords` ON `knowledge_base` (`search_keywords`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_dedupe_signature` ON `knowledge_base` (`dedupe_signature`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_review_state` ON `knowledge_base` (`review_state`,`verification_state`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_lifecycle_state` ON `knowledge_base` (`lifecycle_state`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_review_queue` ON `knowledge_base` (`needs_human_review`,`review_priority`,`updated_at`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_last_success_at` ON `knowledge_base` (`last_success_at`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_quality_v2` ON `knowledge_base` (`quality_score_v2`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_product_error_updated` ON `knowledge_base` (`product_id`,`error_code_text`,`updated_at`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_base_effective_updated` ON `knowledge_base` (`effectiveness_rate`,`updated_at`);--> statement-breakpoint
CREATE TABLE `knowledge_feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`knowledge_base_id` text NOT NULL,
	`ticket_id` text,
	`engineer_id` text,
	`user_id` text,
	`rating` text,
	`is_helpful` integer,
	`notes` text,
	`context_snapshot` text DEFAULT '{}' NOT NULL,
	`feedback_weight` real DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`knowledge_base_id`) REFERENCES `knowledge_base`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`engineer_id`) REFERENCES `engineers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_knowledge_feedback_knowledge_base_id` ON `knowledge_feedback` (`knowledge_base_id`);--> statement-breakpoint
CREATE TABLE `notification_reads` (
	`id` text PRIMARY KEY NOT NULL,
	`notification_id` text NOT NULL,
	`user_id` text NOT NULL,
	`read_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`notification_id`) REFERENCES `notifications`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_notification_reads_notification_user` ON `notification_reads` (`notification_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `idx_notification_reads_user_id` ON `notification_reads` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_notification_reads_notification_id` ON `notification_reads` (`notification_id`);--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`body` text,
	`type` text NOT NULL,
	`target_role` text,
	`target_user_id` text,
	`related_type` text,
	`related_id` text,
	`created_by` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_notifications_created_at` ON `notifications` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_notifications_target_user_id` ON `notifications` (`target_user_id`);--> statement-breakpoint
CREATE TABLE `product_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name_ar` text NOT NULL,
	`slug` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_categories_slug_unique` ON `product_categories` (`slug`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`brand_id` text NOT NULL,
	`model` text NOT NULL,
	`description` text,
	`is_active` integer DEFAULT 1 NOT NULL,
	`normalized_model` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `product_categories`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`brand_id`) REFERENCES `brands`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_products_brand_model` ON `products` (`brand_id`,`model`);--> statement-breakpoint
CREATE INDEX `idx_products_category_id` ON `products` (`category_id`);--> statement-breakpoint
CREATE INDEX `idx_products_brand_id` ON `products` (`brand_id`);--> statement-breakpoint
CREATE INDEX `idx_products_is_active` ON `products` (`is_active`);--> statement-breakpoint
CREATE INDEX `idx_products_normalized_model` ON `products` (`normalized_model`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`full_name` text DEFAULT 'مستخدم جديد' NOT NULL,
	`phone` text,
	`email` text,
	`engineer_id` text,
	`is_active` integer DEFAULT 1 NOT NULL,
	`role_override` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`engineer_id`) REFERENCES `engineers`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_phone_unique` ON `profiles` (`phone`);--> statement-breakpoint
CREATE INDEX `idx_profiles_engineer_id` ON `profiles` (`engineer_id`);--> statement-breakpoint
CREATE TABLE `system_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`customer_system_id` text NOT NULL,
	`product_id` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`serial_number` text,
	`warranty_status` text DEFAULT 'unknown' NOT NULL,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`customer_system_id`) REFERENCES `customer_systems`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_system_assets_customer_system_id` ON `system_assets` (`customer_system_id`);--> statement-breakpoint
CREATE INDEX `idx_system_assets_product_id` ON `system_assets` (`product_id`);--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` text PRIMARY KEY NOT NULL,
	`customer_id` text NOT NULL,
	`customer_system_id` text,
	`ticket_type` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`priority` text DEFAULT 'medium' NOT NULL,
	`description` text NOT NULL,
	`affected_product_id` text,
	`error_code_text` text,
	`category_id` text,
	`error_code_id` text,
	`solution_type` text,
	`remote_solution` text,
	`remote_solution_notes` text,
	`knowledge_base_id` text,
	`created_by` text,
	`resolved_by` text,
	`resolved_at` text,
	`status_reason` text,
	`status_updated_by` text,
	`status_updated_at` text,
	`closed_at` text,
	`archive_tags` text DEFAULT '[]' NOT NULL,
	`classification_metadata` text DEFAULT '{}' NOT NULL,
	`archiving_freshness_at` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`customer_system_id`) REFERENCES `customer_systems`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`affected_product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`category_id`) REFERENCES `product_categories`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`error_code_id`) REFERENCES `error_codes`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`knowledge_base_id`) REFERENCES `knowledge_base`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_tickets_customer_id` ON `tickets` (`customer_id`);--> statement-breakpoint
CREATE INDEX `idx_tickets_status` ON `tickets` (`status`);--> statement-breakpoint
CREATE INDEX `idx_tickets_priority` ON `tickets` (`priority`);--> statement-breakpoint
CREATE INDEX `idx_tickets_created_at` ON `tickets` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_tickets_affected_product_id` ON `tickets` (`affected_product_id`);--> statement-breakpoint
CREATE INDEX `idx_tickets_category_id` ON `tickets` (`category_id`);--> statement-breakpoint
CREATE INDEX `idx_tickets_error_code_id` ON `tickets` (`error_code_id`);--> statement-breakpoint
CREATE INDEX `idx_tickets_error_code_text` ON `tickets` (`error_code_text`);--> statement-breakpoint
CREATE TABLE `user_roles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`role` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_user_roles_user_role` ON `user_roles` (`user_id`,`role`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);