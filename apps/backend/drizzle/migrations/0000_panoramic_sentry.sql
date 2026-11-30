CREATE TABLE "clubs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clubs_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "double_courts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"round_id" uuid NOT NULL,
	"field_number" integer NOT NULL,
	"team_a_player1" uuid NOT NULL,
	"team_a_player2" uuid NOT NULL,
	"team_b_player1" uuid NOT NULL,
	"team_b_player2" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"club_id" uuid NOT NULL,
	"name" text NOT NULL,
	"archived" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rounds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"training_day_id" uuid NOT NULL,
	"sequence" integer NOT NULL,
	"paused_player_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"singles_field_number" integer,
	"singles_player_a" uuid,
	"singles_player_b" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"sid" varchar PRIMARY KEY NOT NULL,
	"sess" json NOT NULL,
	"expire" timestamp (6) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "training_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"club_id" uuid NOT NULL,
	"date" date NOT NULL,
	"field_count" integer NOT NULL,
	"status" text NOT NULL,
	"strength_order" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "training_days_status_check" CHECK ("training_days"."status" IN ('running', 'finished'))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"club_id" uuid NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_role_check" CHECK ("users"."role" IN ('trainer', 'member'))
);
--> statement-breakpoint
ALTER TABLE "double_courts" ADD CONSTRAINT "double_courts_round_id_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "double_courts" ADD CONSTRAINT "double_courts_team_a_player1_members_id_fk" FOREIGN KEY ("team_a_player1") REFERENCES "public"."members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "double_courts" ADD CONSTRAINT "double_courts_team_a_player2_members_id_fk" FOREIGN KEY ("team_a_player2") REFERENCES "public"."members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "double_courts" ADD CONSTRAINT "double_courts_team_b_player1_members_id_fk" FOREIGN KEY ("team_b_player1") REFERENCES "public"."members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "double_courts" ADD CONSTRAINT "double_courts_team_b_player2_members_id_fk" FOREIGN KEY ("team_b_player2") REFERENCES "public"."members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rounds" ADD CONSTRAINT "rounds_training_day_id_training_days_id_fk" FOREIGN KEY ("training_day_id") REFERENCES "public"."training_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rounds" ADD CONSTRAINT "rounds_singles_player_a_members_id_fk" FOREIGN KEY ("singles_player_a") REFERENCES "public"."members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rounds" ADD CONSTRAINT "rounds_singles_player_b_members_id_fk" FOREIGN KEY ("singles_player_b") REFERENCES "public"."members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_days" ADD CONSTRAINT "training_days_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "double_courts_round_field_idx" ON "double_courts" USING btree ("round_id","field_number");--> statement-breakpoint
CREATE INDEX "members_club_id_idx" ON "members" USING btree ("club_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rounds_training_day_sequence_idx" ON "rounds" USING btree ("training_day_id","sequence");--> statement-breakpoint
CREATE INDEX "idx_session_expire" ON "session" USING btree ("expire");--> statement-breakpoint
CREATE UNIQUE INDEX "training_days_one_running_per_club" ON "training_days" USING btree ("club_id") WHERE "training_days"."status" = 'running';--> statement-breakpoint
CREATE INDEX "users_club_id_idx" ON "users" USING btree ("club_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_club_role_unique" ON "users" USING btree ("club_id","role");