import { publicProcedure } from "../index";
import type { RouterClient } from "@orpc/server";
import type { InferRouterInputs } from "@orpc/server";
import type { InferRouterOutputs } from "@orpc/server";
import { filesRouter } from "./files";
import { usersRouter } from "./users";
import { patientProfilesRouter } from "./patient-profiles";
import { medicationsRouter } from "./medications";
import { medicationLogsRouter } from "./medication-logs";
import { symptomEntriesRouter } from "./symptom-entries";
import { checklistItemsRouter } from "./checklist-items";
import { checklistCompletionsRouter } from "./checklist-completions";
import { notificationsRouter } from "./notifications";
import { notificationPreferencesRouter } from "./notification-preferences";
import { nursePatientAssignmentsRouter } from "./nurse-patient-assignments";
import { otpVerificationsRouter } from "./otp-verifications";

export const appRouter = {
  healthCheck: publicProcedure.handler(() => {
    return "OK";
  }),
  files: filesRouter,
  users: usersRouter,
  patientProfiles: patientProfilesRouter,
  medications: medicationsRouter,
  medicationLogs: medicationLogsRouter,
  symptomEntries: symptomEntriesRouter,
  checklistItems: checklistItemsRouter,
  checklistCompletions: checklistCompletionsRouter,
  notifications: notificationsRouter,
  notificationPreferences: notificationPreferencesRouter,
  nursePatientAssignments: nursePatientAssignmentsRouter,
  otpVerifications: otpVerificationsRouter,
};
export type AppRouter = typeof appRouter;
export type AppRouterClient = RouterClient<typeof appRouter>;
export type Inputs = InferRouterInputs<typeof appRouter>;
export type Outputs = InferRouterOutputs<typeof appRouter>;
