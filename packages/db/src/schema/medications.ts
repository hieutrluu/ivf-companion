import { pgTable, text, decimal, timestamp, date, time } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import {
  dosageUnitEnum,
  frequencyEnum,
  administrationRouteEnum,
  medicationStatusEnum,
} from "./enums";

export const medications = pgTable("medications", {
  id: text("id").primaryKey(),
  patientId: text("patient_id").notNull(),
  createdById: text("created_by_id").notNull(),
  name: text("name").notNull(),
  dosage: decimal("dosage", { precision: 10, scale: 2 }).notNull(),
  dosageUnit: dosageUnitEnum("dosage_unit").notNull(),
  frequency: frequencyEnum("frequency").notNull(),
  administrationTime: time("administration_time"),
  route: administrationRouteEnum("route").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  status: medicationStatusEnum("status").default("active").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertMedicationsSchema = createInsertSchema(medications, {
  name: (schema) => schema.min(1).max(255),
  administrationTime: (schema) => schema.optional(),
  endDate: (schema) => schema.optional(),
  notes: (schema) => schema.optional(),
});

export const selectMedicationsSchema = createSelectSchema(medications, {
  administrationTime: (schema) => schema.optional(),
  endDate: (schema) => schema.optional(),
  notes: (schema) => schema.optional(),
});

export const updateMedicationsSchema = selectMedicationsSchema
  .partial()
  .required({ id: true });

export const medicationsFormSchema = insertMedicationsSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const medicationsEditFormSchema = medicationsFormSchema.partial();

export const medicationsRouterOutputSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  createdById: z.string(),
  name: z.string(),
  dosage: z.string(),
  dosageUnit: z.string(),
  frequency: z.string(),
  administrationTime: z.string().nullable().optional(),
  route: z.string(),
  startDate: z.string(),
  endDate: z.string().nullable().optional(),
  status: z.string(),
  notes: z.string().nullable().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
