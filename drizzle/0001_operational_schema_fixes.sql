ALTER TABLE `tickets` ADD COLUMN `root_cause` text;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `system_options` (
	`id` text PRIMARY KEY NOT NULL,
	`group` text NOT NULL,
	`label` text NOT NULL,
	`value` text NOT NULL,
	`parent_value` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `idx_system_options_group_value` ON `system_options` (`group`,`value`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_system_options_group` ON `system_options` (`group`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_system_options_parent` ON `system_options` (`parent_value`);--> statement-breakpoint
CREATE VIRTUAL TABLE IF NOT EXISTS `knowledge_fts` USING fts5(
  `title`,
  `error_code_text`,
  `search_keywords`,
  `issue_description`,
  `solution_steps`,
  content='knowledge_base',
  content_rowid='rowid'
);--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_knowledge_fts_insert`
AFTER INSERT ON `knowledge_base`
FOR EACH ROW
BEGIN
  INSERT INTO `knowledge_fts`(rowid, title, error_code_text, search_keywords, issue_description, solution_steps)
  VALUES (NEW.rowid, NEW.title, NEW.error_code_text, NEW.search_keywords, NEW.issue_description, NEW.solution_steps);
END;--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_knowledge_fts_delete`
AFTER DELETE ON `knowledge_base`
FOR EACH ROW
BEGIN
  INSERT INTO `knowledge_fts`(`knowledge_fts`, rowid, title, error_code_text, search_keywords, issue_description, solution_steps)
  VALUES ('delete', OLD.rowid, OLD.title, OLD.error_code_text, OLD.search_keywords, OLD.issue_description, OLD.solution_steps);
END;--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS `trg_knowledge_fts_update`
AFTER UPDATE ON `knowledge_base`
FOR EACH ROW
BEGIN
  INSERT INTO `knowledge_fts`(`knowledge_fts`, rowid, title, error_code_text, search_keywords, issue_description, solution_steps)
  VALUES ('delete', OLD.rowid, OLD.title, OLD.error_code_text, OLD.search_keywords, OLD.issue_description, OLD.solution_steps);
  INSERT INTO `knowledge_fts`(rowid, title, error_code_text, search_keywords, issue_description, solution_steps)
  VALUES (NEW.rowid, NEW.title, NEW.error_code_text, NEW.search_keywords, NEW.issue_description, NEW.solution_steps);
END;--> statement-breakpoint
INSERT INTO `knowledge_fts`(`knowledge_fts`) VALUES ('rebuild');--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `user_roles_v2_migration` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`role` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
INSERT OR IGNORE INTO `user_roles_v2_migration` (`id`, `user_id`, `role`, `created_at`)
SELECT `id`, `user_id`, `role`, `created_at`
FROM `user_roles`
WHERE EXISTS (SELECT 1 FROM `users` WHERE `users`.`id` = `user_roles`.`user_id`);--> statement-breakpoint
DROP TABLE `user_roles`;--> statement-breakpoint
ALTER TABLE `user_roles_v2_migration` RENAME TO `user_roles`;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `idx_user_roles_user_role` ON `user_roles` (`user_id`,`role`);--> statement-breakpoint
PRAGMA foreign_keys=ON;
