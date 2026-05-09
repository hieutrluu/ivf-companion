import type { InstaQLEntity } from "@instantdb/react-native";
import type { AppSchema } from "@/instant.schema";

export type AppUser = InstaQLEntity<AppSchema, "$users">;
export type PatientProfile = InstaQLEntity<AppSchema, "patientProfiles">;
export type Medication = InstaQLEntity<AppSchema, "medications">;
export type MedicationLog = InstaQLEntity<AppSchema, "medicationLogs">;
export type SymptomEntry = InstaQLEntity<AppSchema, "symptomEntries">;
export type ChecklistItem = InstaQLEntity<AppSchema, "checklistItems">;
export type ChecklistCompletion = InstaQLEntity<
  AppSchema,
  "checklistCompletions"
>;
export type Notification = InstaQLEntity<AppSchema, "notifications">;
export type NotificationPreferences = InstaQLEntity<
  AppSchema,
  "notificationPreferences"
>;
export type NursePatientAssignment = InstaQLEntity<
  AppSchema,
  "nursePatientAssignments"
>;

export type PatientProfileWithRelations = InstaQLEntity<
  AppSchema,
  "patientProfiles",
  {
    medications: { logs: object };
    medicationLogs: object;
    symptomEntries: object;
    checklistCompletions: { item: object };
  }
>;
