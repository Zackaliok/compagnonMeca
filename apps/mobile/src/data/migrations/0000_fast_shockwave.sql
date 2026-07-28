CREATE TABLE `maintenance_records` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`date` text NOT NULL,
	`mileage_at_service` real NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`cost` real,
	`attachments` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`make` text NOT NULL,
	`model` text NOT NULL,
	`nickname` text,
	`year` integer,
	`registration` text,
	`current_mileage` real NOT NULL,
	`photo_uri` text,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
