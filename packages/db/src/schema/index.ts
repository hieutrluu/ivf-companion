import { pgRole } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const authenticatedUserRole = pgRole("authenticated_user").existing();

// ============================================================================
// FORM SCHEMAS (built-in users/files - external auth)
// ============================================================================

export const userFormSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .optional()
    .or(z.literal("")),
});

export const userEditFormSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

export const fileUploadSchema = z.object({
  file: z.instanceof(File),
});

export const fileBatchUploadSchema = z.object({
  files: z
    .array(z.instanceof(File)),
});

// ============================================================================
// BUILT-IN ENTITY SCHEMAS
// ============================================================================
export * from "./users";
export * from "./files";

// ============================================================================
// IVF DOMAIN SCHEMAS
// ============================================================================
export * from "./enums";
export * from "./patient-profiles";
export * from "./medications";
export * from "./medication-logs";
export * from "./symptom-entries";
export * from "./checklist-items";
export * from "./checklist-completions";
export * from "./notifications";
export * from "./notification-preferences";
export * from "./nurse-patient-assignments";
export * from "./otp-verifications";
