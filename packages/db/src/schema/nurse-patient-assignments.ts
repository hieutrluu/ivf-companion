import { pgTable, text, boolean, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const nursePatientAssignments = pgTable(
  "nurse_patient_assignments",
  {
    id: text("id").primaryKey(),
    nurseId: text("nurse_id").notNull(),
    patientId: text("patient_id").notNull(),
    assignedAt: timestamp("assigned_at").defaultNow().notNull(),
    active: boolean("active").default(true).notNull(),
  },
  (table) => [
    unique("nurse_patient_unique").on(table.nurseId, table.patientId),
  ],
);

export const insertNursePatientAssignmentsSchema = createInsertSchema(
  nursePatientAssignments,
);

export const selectNursePatientAssignmentsSchema = createSelectSchema(
  nursePatientAssignments,
);

export const updateNursePatientAssignmentsSchema =
  selectNursePatientAssignmentsSchema.partial().required({ id: true });

export const nursePatientAssignmentsFormSchema =
  insertNursePatientAssignmentsSchema.omit({
    id: true,
    assignedAt: true,
  });

export const nursePatientAssignmentsEditFormSchema =
  nursePatientAssignmentsFormSchema.partial();

export const nursePatientAssignmentsRouterOutputSchema = z.object({
  id: z.string(),
  nurseId: z.string(),
  patientId: z.string(),
  assignedAt: z.date(),
  active: z.boolean(),
});
