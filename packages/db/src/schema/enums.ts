import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["patient", "nurse"]);

export const ivfStageEnum = pgEnum("ivf_stage", [
  "stimulation",
  "retrieval",
  "fertilization",
  "culture",
  "transfer",
  "pregnancy_test",
]);

export const dosageUnitEnum = pgEnum("dosage_unit", ["IU", "mg", "mcg"]);

export const frequencyEnum = pgEnum("frequency", [
  "once_daily",
  "twice_daily",
  "three_times_daily",
  "as_needed",
]);

export const administrationRouteEnum = pgEnum("administration_route", [
  "subcutaneous_injection",
  "oral_capsule",
  "oral_tablet",
  "intramuscular_injection",
  "vaginal",
]);

export const medicationStatusEnum = pgEnum("medication_status", [
  "active",
  "pending",
  "completed",
  "discontinued",
]);

export const checklistTypeEnum = pgEnum("checklist_type", [
  "daily",
  "stage_preparation",
]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "medication_reminder",
  "appointment_alert",
  "wellness_tip",
  "nurse_alert",
]);
