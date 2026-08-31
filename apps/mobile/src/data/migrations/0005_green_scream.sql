CREATE TABLE `bluetooth_device_links` (
	`id` text PRIMARY KEY NOT NULL,
	`address` text NOT NULL,
	`name` text,
	`vehicle_ids` text DEFAULT '[]' NOT NULL,
	`auto_track` integer DEFAULT true NOT NULL,
	`last_seen_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bluetooth_device_links_address_idx` ON `bluetooth_device_links` (`address`);--> statement-breakpoint
CREATE TABLE `trips` (
	`id` text PRIMARY KEY NOT NULL,
	`device_address` text NOT NULL,
	`device_name` text,
	`vehicle_id` text,
	`candidate_vehicle_ids` text DEFAULT '[]' NOT NULL,
	`started_at` text NOT NULL,
	`ended_at` text,
	`distance_km` real NOT NULL,
	`status` text NOT NULL,
	`source` text NOT NULL,
	`applied_mileage` real,
	`attributed_at` text,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `trips_vehicle_id_idx` ON `trips` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `trips_status_idx` ON `trips` (`status`);--> statement-breakpoint
CREATE INDEX `trips_started_at_idx` ON `trips` (`started_at`);