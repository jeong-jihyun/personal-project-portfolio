ALTER TABLE "assets" ADD COLUMN "original_url" text;--> statement-breakpoint
ALTER TABLE "assets" ADD COLUMN "original_storage_key" text;--> statement-breakpoint
ALTER TABLE "assets" ADD COLUMN "watermarked" boolean DEFAULT false NOT NULL;