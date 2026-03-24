import {
  pgTable,
  text,
  date,
  integer,
  boolean,
  decimal,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const symptomEntries = pgTable(
  "symptom_entries",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id").notNull(),
    date: date("date").notNull(),
    abdominalPain: integer("abdominal_pain"),
    fatigue: integer("fatigue"),
    nausea: boolean("nausea").default(false).notNull(),
    breastTenderness: boolean("breast_tenderness").default(false).notNull(),
    weightKg: decimal("weight_kg", { precision: 5, scale: 2 }),
    temperatureCelsius: decimal("temperature_celsius", {
      precision: 4,
      scale: 2,
    }),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [unique("symptom_entry_unique").on(table.patientId, table.date)],
);

export const insertSymptomEntriesSchema = createInsertSchema(symptomEntries, {
  abdominalPain: (schema) => schema.optional(),
  fatigue: (schema) => schema.optional(),
  weightKg: (schema) => schema.optional(),
  temperatureCelsius: (schema) => schema.optional(),
  notes: (schema) => schema.optional(),
});

export const selectSymptomEntriesSchema = createSelectSchema(symptomEntries, {
  abdominalPain: (schema) => schema.optional(),
  fatigue: (schema) => schema.optional(),
  weightKg: (schema) => schema.optional(),
  temperatureCelsius: (schema) => schema.optional(),
  notes: (schema) => schema.optional(),
});

export const updateSymptomEntriesSchema = selectSymptomEntriesSchema
  .partial()
  .required({ id: true });

export const symptomEntriesFormSchema = insertSymptomEntriesSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const symptomEntriesEditFormSchema = symptomEntriesFormSchema.partial();

export const symptomEntriesRouterOutputSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  date: z.string(),
  abdominalPain: z.number().nullable().optional(),
  fatigue: z.number().nullable().optional(),
  nausea: z.boolean(),
  breastTenderness: z.boolean(),
  weightKg: z.string().nullable().optional(),
  temperatureCelsius: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
