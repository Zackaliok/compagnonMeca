ALTER TABLE `vehicles` ADD `engine` text;--> statement-breakpoint
ALTER TABLE `vehicles` ADD `oil_grade` text;--> statement-breakpoint
ALTER TABLE `vehicles` ADD `insurance_until` text;--> statement-breakpoint
ALTER TABLE `vehicles` ADD `disabled_rule_keys` text DEFAULT '[]' NOT NULL;