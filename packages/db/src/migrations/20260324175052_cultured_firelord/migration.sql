CREATE TYPE "administration_route" AS ENUM('subcutaneous_injection', 'oral_capsule', 'oral_tablet', 'intramuscular_injection', 'vaginal');--> statement-breakpoint
CREATE TYPE "checklist_type" AS ENUM('daily', 'stage_preparation');--> statement-breakpoint
CREATE TYPE "dosage_unit" AS ENUM('IU', 'mg', 'mcg');--> statement-breakpoint
CREATE TYPE "frequency" AS ENUM('once_daily', 'twice_daily', 'three_times_daily', 'as_needed');--> statement-breakpoint
CREATE TYPE "ivf_stage" AS ENUM('stimulation', 'retrieval', 'fertilization', 'culture', 'transfer', 'pregnancy_test');--> statement-breakpoint
CREATE TYPE "medication_status" AS ENUM('active', 'pending', 'completed', 'discontinued');--> statement-breakpoint
CREATE TYPE "notification_type" AS ENUM('medication_reminder', 'appointment_alert', 'wellness_tip', 'nurse_alert');--> statement-breakpoint
CREATE TYPE "user_role" AS ENUM('patient', 'nurse');--> statement-breakpoint
CREATE TABLE "patient_profiles" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL UNIQUE,
	"treating_doctor" text,
	"current_cycle" integer DEFAULT 1 NOT NULL,
	"current_stage" "ivf_stage",
	"current_stage_day" integer,
	"assigned_nurse_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "medications" (
	"id" text PRIMARY KEY,
	"patient_id" text NOT NULL,
	"created_by_id" text NOT NULL,
	"name" text NOT NULL,
	"dosage" numeric(10,2) NOT NULL,
	"dosage_unit" "dosage_unit" NOT NULL,
	"frequency" "frequency" NOT NULL,
	"administration_time" time,
	"route" "administration_route" NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"status" "medication_status" DEFAULT 'active'::"medication_status" NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "medication_logs" (
	"id" text PRIMARY KEY,
	"medication_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"scheduled_date" date NOT NULL,
	"scheduled_time" time NOT NULL,
	"taken_at" timestamp,
	"skipped" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "symptom_entries" (
	"id" text PRIMARY KEY,
	"patient_id" text NOT NULL,
	"date" date NOT NULL,
	"abdominal_pain" integer,
	"fatigue" integer,
	"nausea" boolean DEFAULT false NOT NULL,
	"breast_tenderness" boolean DEFAULT false NOT NULL,
	"weight_kg" numeric(5,2),
	"temperature_celsius" numeric(4,2),
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "symptom_entry_unique" UNIQUE("patient_id","date")
);
--> statement-breakpoint
CREATE TABLE "checklist_items" (
	"id" text PRIMARY KEY,
	"title" text NOT NULL,
	"description" text,
	"stage" "ivf_stage",
	"checklist_type" "checklist_type" NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"due_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checklist_completions" (
	"id" text PRIMARY KEY,
	"checklist_item_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"completed_at" timestamp DEFAULT now() NOT NULL,
	"date" date NOT NULL,
	CONSTRAINT "checklist_completion_unique" UNIQUE("checklist_item_id","patient_id","date")
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" text PRIMARY KEY,
	"recipient_id" text NOT NULL,
	"sender_id" text,
	"type" "notification_type" NOT NULL,
	"title" text NOT NULL,
	"body" text,
	"read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL UNIQUE,
	"medication_reminders" boolean DEFAULT true NOT NULL,
	"appointment_alerts" boolean DEFAULT true NOT NULL,
	"wellness_tips" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nurse_patient_assignments" (
	"id" text PRIMARY KEY,
	"nurse_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"assigned_at" timestamp DEFAULT now() NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "nurse_patient_unique" UNIQUE("nurse_id","patient_id")
);
--> statement-breakpoint
CREATE TABLE "otp_verifications" (
	"id" text PRIMARY KEY,
	"phone_number" text NOT NULL,
	"code" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
