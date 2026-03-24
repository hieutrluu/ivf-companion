import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { ivfStageEnum } from "./enums";

export const patientProfiles = pgTable("patient_profiles", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  treatingDoctor: text("treating_doctor"),
  currentCycle: integer("current_cycle").default(1).notNull(),
  currentStage: ivfStageEnum("current_stage"),
  currentStageDay: integer("current_stage_day"),
  assignedNurseId: text("assigned_nurse_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPatientProfilesSchema = createInsertSchema(patientProfiles, {
  userId: (schema) => schema.min(1),
  treatingDoctor: (schema) => schema.optional(),
  currentStage: (schema) => schema.optional(),
  currentStageDay: (schema) => schema.optional(),
  assignedNurseId: (schema) => schema.optional(),
});

export const selectPatientProfilesSchema = createSelectSchema(patientProfiles, {
  treatingDoctor: (schema) => schema.optional(),
  currentStage: (schema) => schema.optional(),
  currentStageDay: (schema) => schema.optional(),
  assignedNurseId: (schema) => schema.optional(),
});

export const updatePatientProfilesSchema = selectPatientProfilesSchema
  .partial()
  .required({ id: true });

export const patientProfilesFormSchema = insertPatientProfilesSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const patientProfilesEditFormSchema = patientProfilesFormSchema.partial();

export const patientProfilesRouterOutputSchema = z.object({
  id: z.string(),
  userId: z.string(),
  treatingDoctor: z.string().nullable().optional(),
  currentCycle: z.number(),
  currentStage: z.string().nullable().optional(),
  currentStageDay: z.number().nullable().optional(),
  assignedNurseId: z.string().nullable().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
