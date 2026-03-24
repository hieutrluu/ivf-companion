import { pgTable, text, date, time, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const medicationLogs = pgTable("medication_logs", {
  id: text("id").primaryKey(),
  medicationId: text("medication_id").notNull(),
  patientId: text("patient_id").notNull(),
  scheduledDate: date("scheduled_date").notNull(),
  scheduledTime: time("scheduled_time").notNull(),
  takenAt: timestamp("taken_at"),
  skipped: boolean("skipped").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMedicationLogsSchema = createInsertSchema(medicationLogs, {
  takenAt: (schema) => schema.optional(),
});

export const selectMedicationLogsSchema = createSelectSchema(medicationLogs, {
  takenAt: (schema) => schema.optional(),
});

export const updateMedicationLogsSchema = selectMedicationLogsSchema
  .partial()
  .required({ id: true });

export const medicationLogsFormSchema = insertMedicationLogsSchema.omit({
  id: true,
  createdAt: true,
});

export const medicationLogsEditFormSchema = medicationLogsFormSchema.partial();

export const medicationLogsRouterOutputSchema = z.object({
  id: z.string(),
  medicationId: z.string(),
  patientId: z.string(),
  scheduledDate: z.string(),
  scheduledTime: z.string(),
  takenAt: z.date().nullable().optional(),
  skipped: z.boolean(),
  createdAt: z.date(),
});
