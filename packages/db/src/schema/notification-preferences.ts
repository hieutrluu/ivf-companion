import { pgTable, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const notificationPreferences = pgTable("notification_preferences", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  medicationReminders: boolean("medication_reminders").default(true).notNull(),
  appointmentAlerts: boolean("appointment_alerts").default(true).notNull(),
  wellnessTips: boolean("wellness_tips").default(false).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertNotificationPreferencesSchema = createInsertSchema(
  notificationPreferences,
);

export const selectNotificationPreferencesSchema = createSelectSchema(
  notificationPreferences,
);

export const updateNotificationPreferencesSchema =
  selectNotificationPreferencesSchema.partial().required({ id: true });

export const notificationPreferencesFormSchema =
  insertNotificationPreferencesSchema.omit({
    id: true,
    updatedAt: true,
  });

export const notificationPreferencesEditFormSchema =
  notificationPreferencesFormSchema.partial();

export const notificationPreferencesRouterOutputSchema = z.object({
  id: z.string(),
  userId: z.string(),
  medicationReminders: z.boolean(),
  appointmentAlerts: z.boolean(),
  wellnessTips: z.boolean(),
  updatedAt: z.date(),
});
