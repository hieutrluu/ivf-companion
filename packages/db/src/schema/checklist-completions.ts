import { pgTable, text, date, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const checklistCompletions = pgTable(
  "checklist_completions",
  {
    id: text("id").primaryKey(),
    checklistItemId: text("checklist_item_id").notNull(),
    patientId: text("patient_id").notNull(),
    completedAt: timestamp("completed_at").defaultNow().notNull(),
    date: date("date").notNull(),
  },
  (table) => [
    unique("checklist_completion_unique").on(
      table.checklistItemId,
      table.patientId,
      table.date,
    ),
  ],
);

export const insertChecklistCompletionsSchema = createInsertSchema(
  checklistCompletions,
);

export const selectChecklistCompletionsSchema = createSelectSchema(
  checklistCompletions,
);

export const updateChecklistCompletionsSchema = selectChecklistCompletionsSchema
  .partial()
  .required({ id: true });

export const checklistCompletionsFormSchema =
  insertChecklistCompletionsSchema.omit({
    id: true,
    completedAt: true,
  });

export const checklistCompletionsEditFormSchema =
  checklistCompletionsFormSchema.partial();

export const checklistCompletionsRouterOutputSchema = z.object({
  id: z.string(),
  checklistItemId: z.string(),
  patientId: z.string(),
  completedAt: z.date(),
  date: z.string(),
});
