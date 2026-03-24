import { pgTable, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const otpVerifications = pgTable("otp_verifications", {
  id: text("id").primaryKey(),
  phoneNumber: text("phone_number").notNull(),
  code: text("code").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  verified: boolean("verified").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertOtpVerificationsSchema = createInsertSchema(
  otpVerifications,
  {
    phoneNumber: (schema) => schema.min(1).max(20),
    code: (schema) => schema.min(1).max(6),
  },
);

export const selectOtpVerificationsSchema = createSelectSchema(
  otpVerifications,
);

export const updateOtpVerificationsSchema = selectOtpVerificationsSchema
  .partial()
  .required({ id: true });

export const otpVerificationsFormSchema = insertOtpVerificationsSchema.omit({
  id: true,
  createdAt: true,
});

export const otpVerificationsEditFormSchema =
  otpVerificationsFormSchema.partial();

export const otpVerificationsRouterOutputSchema = z.object({
  id: z.string(),
  phoneNumber: z.string(),
  code: z.string(),
  expiresAt: z.date(),
  verified: z.boolean(),
  createdAt: z.date(),
});
