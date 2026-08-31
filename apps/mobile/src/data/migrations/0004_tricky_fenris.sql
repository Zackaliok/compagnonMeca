CREATE TABLE `technical_inspections` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`date` text NOT NULL,
	`kind` text NOT NULL,
	`result` text NOT NULL,
	`mileage` real NOT NULL,
	`center_name` text,
	`report_number` text,
	`cost` real,
	`valid_until` text,
	`counter_visit_before` text,
	`notes` text,
	`defects` text NOT NULL,
	`attachments` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `technical_inspections_vehicle_id_idx` ON `technical_inspections` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `technical_inspections_date_idx` ON `technical_inspections` (`date`);