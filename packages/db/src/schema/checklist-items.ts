import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { ivfStageEnum, checklistTypeEnum } from "./enums";

export const checklistItems = pgTable("checklist_items", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  stage: ivfStageEnum("stage"),
  checklistType: checklistTypeEnum("checklist_type").notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  dueBy: text("due_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertChecklistItemsSchema = createInsertSchema(checklistItems, {
  title: (schema) => schema.min(1).max(500),
  description: (schema) => schema.optional(),
  stage: (schema) => schema.optional(),
  dueBy: (schema) => schema.optional(),
});

export const selectChecklistItemsSchema = createSelectSchema(checklistItems, {
  description: (schema) => schema.optional(),
  stage: (schema) => schema.optional(),
  dueBy: (schema) => schema.optional(),
});

export const updateChecklistItemsSchema = selectChecklistItemsSchema
  .partial()
  .required({ id: true });

export const checklistItemsFormSchema = insertChecklistItemsSchema.omit({
  id: true,
  createdAt: true,
});

export const checklistItemsEditFormSchema = checklistItemsFormSchema.partial();

export const checklistItemsRouterOutputSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  stage: z.string().nullable().optional(),
  checklistType: z.string(),
  sortOrder: z.number(),
  dueBy: z.string().nullable().optional(),
  createdAt: z.date(),
});
