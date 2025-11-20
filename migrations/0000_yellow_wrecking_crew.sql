CREATE TABLE "accounts" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"location" text DEFAULT 'florida' NOT NULL,
	"last_visit" timestamp
);
--> statement-breakpoint
CREATE TABLE "company_documents" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"location" text DEFAULT 'florida' NOT NULL,
	"filename" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pitch_recommendations" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" varchar NOT NULL,
	"product_name" text NOT NULL,
	"category" text NOT NULL,
	"key_points" text[] NOT NULL,
	"pairing_suggestions" text[] NOT NULL,
	"insights" text[]
);
--> statement-breakpoint
CREATE TABLE "pour_cost_analysis" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visit_id" varchar NOT NULL,
	"spirit_name" text NOT NULL,
	"wholesale_price" numeric(10, 2) NOT NULL,
	"cocktail_name" text NOT NULL,
	"cocktail_price" numeric(10, 2) NOT NULL,
	"pour_size" numeric(4, 2) NOT NULL,
	"pour_cost" numeric(10, 2) NOT NULL,
	"pour_cost_percentage" numeric(5, 2) NOT NULL,
	"status" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visits" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" varchar NOT NULL,
	"account_name" text NOT NULL,
	"food_menu_filename" text,
	"cocktail_menu_filename" text,
	"additional_docs_filename" text,
	"pitch_summary" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pitch_recommendations" ADD CONSTRAINT "pitch_recommendations_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pour_cost_analysis" ADD CONSTRAINT "pour_cost_analysis_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;