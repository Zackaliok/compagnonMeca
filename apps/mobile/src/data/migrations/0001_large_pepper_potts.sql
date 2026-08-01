CREATE TABLE `maintenance_reminders` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`kind` text NOT NULL,
	`status` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`due_date` text NOT NULL,
	`due_mileage` real,
	`rule_key` text,
	`anchor_record_id` text,
	`postponed_count` integer NOT NULL,
	`last_reminded_at` text,
	`completed_at` text,
	`completed_record_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `maintenance_reminders_vehicle_id_idx` ON `maintenance_reminders` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `maintenance_reminders_due_date_idx` ON `maintenance_reminders` (`due_date`);