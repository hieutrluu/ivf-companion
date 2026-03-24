import { pgTable, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { notificationTypeEnum } from "./enums";

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey(),
  recipientId: text("recipient_id").notNull(),
  senderId: text("sender_id"),
  type: notificationTypeEnum("type").notNull(),
  title: text("title").notNull(),
  body: text("body"),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertNotificationsSchema = createInsertSchema(notifications, {
  title: (schema) => schema.min(1).max(500),
  senderId: (schema) => schema.optional(),
  body: (schema) => schema.optional(),
});

export const selectNotificationsSchema = createSelectSchema(notifications, {
  senderId: (schema) => schema.optional(),
  body: (schema) => schema.optional(),
});

export const updateNotificationsSchema = selectNotificationsSchema
  .partial()
  .required({ id: true });

export const notificationsFormSchema = insertNotificationsSchema.omit({
  id: true,
  createdAt: true,
});

export const notificationsEditFormSchema = notificationsFormSchema.partial();

export const notificationsRouterOutputSchema = z.object({
  id: z.string(),
  recipientId: z.string(),
  senderId: z.string().nullable().optional(),
  type: z.string(),
  title: z.string(),
  body: z.string().nullable().optional(),
  read: z.boolean(),
  createdAt: z.date(),
});
