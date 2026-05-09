// Docs: https://www.instantdb.com/docs/modeling-data

import { i } from "@instantdb/react-native";

const _schema = i.schema({
  entities: {
    $files: i.entity({
      path: i.string().unique().indexed(),
      url: i.string(),
    }),
    $users: i.entity({
      email: i.string().unique().indexed().optional(),
      firstName: i.string().optional(),
      lastName: i.string().optional(),
      role: i.string().indexed().optional(), // "patient" | "nurse"
      profilePictureUrl: i.string().optional(),
      createdAt: i.number().indexed().optional(),
    }),
    patientProfiles: i.entity({
      treatingDoctor: i.string().optional(),
      currentCycle: i.number(),
      currentStage: i.string().indexed().optional(),
      currentStageDay: i.number().optional(),
      createdAt: i.number().indexed(),
      updatedAt: i.number().indexed(),
    }),
    medications: i.entity({
      name: i.string().indexed(),
      dosage: i.string(),
      dosageUnit: i.string(),
      frequency: i.string(),
      administrationTime: i.string().optional(),
      route: i.string(),
      startDate: i.string().indexed(),
      endDate: i.string().optional(),
      status: i.string().indexed(),
      notes: i.string().optional(),
      createdAt: i.number().indexed(),
      updatedAt: i.number().indexed(),
    }),
    medicationLogs: i.entity({
      scheduledDate: i.string().indexed(),
      scheduledTime: i.string(),
      takenAt: i.number().optional(),
      skipped: i.boolean(),
      createdAt: i.number().indexed(),
    }),
    symptomEntries: i.entity({
      date: i.string().indexed(),
      abdominalPain: i.number().optional(),
      fatigue: i.number().optional(),
      nausea: i.boolean(),
      breastTenderness: i.boolean(),
      weightKg: i.string().optional(),
      temperatureCelsius: i.string().optional(),
      notes: i.string().optional(),
      createdAt: i.number().indexed(),
      updatedAt: i.number().indexed(),
    }),
    checklistItems: i.entity({
      title: i.string().indexed(),
      description: i.string().optional(),
      stage: i.string().indexed().optional(),
      checklistType: i.string().indexed(),
      sortOrder: i.number(),
      dueBy: i.string().optional(),
      createdAt: i.number().indexed(),
    }),
    checklistCompletions: i.entity({
      date: i.string().indexed(),
      completedAt: i.number().indexed(),
    }),
    notifications: i.entity({
      type: i.string().indexed(),
      title: i.string(),
      body: i.string().optional(),
      read: i.boolean().indexed(),
      createdAt: i.number().indexed(),
    }),
    notificationPreferences: i.entity({
      medicationReminders: i.boolean(),
      appointmentAlerts: i.boolean(),
      wellnessTips: i.boolean(),
      updatedAt: i.number().indexed(),
    }),
    nursePatientAssignments: i.entity({
      assignedAt: i.number().indexed(),
      active: i.boolean().indexed(),
    }),
    otpVerifications: i.entity({
      phoneNumber: i.string().indexed(),
      code: i.string(),
      expiresAt: i.number(),
      verified: i.boolean(),
      createdAt: i.number().indexed(),
    }),
  },
  rooms: {},
  links: {
    patientProfileUser: {
      forward: { on: "patientProfiles", has: "one", label: "user" },
      reverse: { on: "$users", has: "one", label: "patientProfile" },
    },
    patientProfileNurse: {
      forward: { on: "patientProfiles", has: "one", label: "assignedNurse" },
      reverse: { on: "$users", has: "many", label: "assignedPatientProfiles" },
    },
    medicationPatient: {
      forward: {
        on: "medications",
        has: "one",
        label: "patient",
        onDelete: "cascade",
      },
      reverse: { on: "patientProfiles", has: "many", label: "medications" },
    },
    medicationCreator: {
      forward: { on: "medications", has: "one", label: "createdBy" },
      reverse: { on: "$users", has: "many", label: "createdMedications" },
    },
    medicationLogMedication: {
      forward: {
        on: "medicationLogs",
        has: "one",
        label: "medication",
        onDelete: "cascade",
      },
      reverse: { on: "medications", has: "many", label: "logs" },
    },
    medicationLogPatient: {
      forward: {
        on: "medicationLogs",
        has: "one",
        label: "patient",
        onDelete: "cascade",
      },
      reverse: { on: "patientProfiles", has: "many", label: "medicationLogs" },
    },
    symptomEntryPatient: {
      forward: {
        on: "symptomEntries",
        has: "one",
        label: "patient",
        onDelete: "cascade",
      },
      reverse: { on: "patientProfiles", has: "many", label: "symptomEntries" },
    },
    checklistCompletionItem: {
      forward: {
        on: "checklistCompletions",
        has: "one",
        label: "item",
        onDelete: "cascade",
      },
      reverse: { on: "checklistItems", has: "many", label: "completions" },
    },
    checklistCompletionPatient: {
      forward: {
        on: "checklistCompletions",
        has: "one",
        label: "patient",
        onDelete: "cascade",
      },
      reverse: {
        on: "patientProfiles",
        has: "many",
        label: "checklistCompletions",
      },
    },
    notificationRecipient: {
      forward: {
        on: "notifications",
        has: "one",
        label: "recipient",
        onDelete: "cascade",
      },
      reverse: { on: "$users", has: "many", label: "notifications" },
    },
    notificationSender: {
      forward: { on: "notifications", has: "one", label: "sender" },
      reverse: { on: "$users", has: "many", label: "sentNotifications" },
    },
    notificationPreferenceUser: {
      forward: { on: "notificationPreferences", has: "one", label: "user" },
      reverse: { on: "$users", has: "one", label: "notificationPreferences" },
    },
    nursePatientAssignmentNurse: {
      forward: { on: "nursePatientAssignments", has: "one", label: "nurse" },
      reverse: { on: "$users", has: "many", label: "nurseAssignments" },
    },
    nursePatientAssignmentPatient: {
      forward: {
        on: "nursePatientAssignments",
        has: "one",
        label: "patient",
        onDelete: "cascade",
      },
      reverse: {
        on: "patientProfiles",
        has: "many",
        label: "nurseAssignments",
      },
    },
  },
});

type _AppSchema = typeof _schema;
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema;

export type { AppSchema };
export default schema;
