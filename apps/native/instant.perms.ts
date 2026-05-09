// Docs: https://www.instantdb.com/docs/permissions

import type { InstantRules } from "@instantdb/react-native";

const rules = {
  $users: {
    allow: {
      view: "auth.id != null",
      create: "true",
      update: "auth.id == data.id",
    },
  },
  $files: {
    allow: {
      view: "auth.id != null",
      create: "auth.id != null",
      delete: "auth.id != null",
    },
  },
  patientProfiles: {
    allow: {
      view: "auth.id != null",
      create: "auth.id != null && auth.id in data.ref('user.id')",
      update:
        "auth.id in data.ref('user.id') || 'nurse' in auth.ref('$user.role')",
      delete: "auth.id in data.ref('user.id')",
    },
  },
  medications: {
    allow: {
      view: "auth.id != null",
      create: "auth.id != null",
      update:
        "auth.id in data.ref('patient.user.id') || auth.id in data.ref('createdBy.id') || 'nurse' in auth.ref('$user.role')",
      delete:
        "auth.id in data.ref('patient.user.id') || auth.id in data.ref('createdBy.id') || 'nurse' in auth.ref('$user.role')",
    },
  },
  medicationLogs: {
    allow: {
      view: "auth.id != null",
      create: "auth.id != null && auth.id in data.ref('patient.user.id')",
      update:
        "auth.id in data.ref('patient.user.id') || 'nurse' in auth.ref('$user.role')",
      delete:
        "auth.id in data.ref('patient.user.id') || 'nurse' in auth.ref('$user.role')",
    },
  },
  symptomEntries: {
    allow: {
      view: "auth.id != null",
      create: "auth.id != null && auth.id in data.ref('patient.user.id')",
      update:
        "auth.id in data.ref('patient.user.id') || 'nurse' in auth.ref('$user.role')",
      delete: "auth.id in data.ref('patient.user.id')",
    },
  },
  checklistItems: {
    allow: {
      view: "auth.id != null",
      create: "'nurse' in auth.ref('$user.role')",
      update: "'nurse' in auth.ref('$user.role')",
      delete: "'nurse' in auth.ref('$user.role')",
    },
  },
  checklistCompletions: {
    allow: {
      view: "auth.id != null",
      create: "auth.id != null && auth.id in data.ref('patient.user.id')",
      update:
        "auth.id in data.ref('patient.user.id') || 'nurse' in auth.ref('$user.role')",
      delete: "auth.id in data.ref('patient.user.id')",
    },
  },
  notifications: {
    allow: {
      view: "auth.id != null && auth.id in data.ref('recipient.id')",
      create:
        "auth.id != null && (auth.id in data.ref('sender.id') || 'nurse' in auth.ref('$user.role'))",
      update: "auth.id in data.ref('recipient.id')",
      delete: "auth.id in data.ref('recipient.id')",
    },
  },
  notificationPreferences: {
    allow: {
      view: "auth.id != null && auth.id in data.ref('user.id')",
      create: "auth.id != null && auth.id in data.ref('user.id')",
      update: "auth.id in data.ref('user.id')",
      delete: "auth.id in data.ref('user.id')",
    },
  },
  nursePatientAssignments: {
    allow: {
      view: "auth.id != null",
      create: "'nurse' in auth.ref('$user.role')",
      update: "'nurse' in auth.ref('$user.role')",
      delete: "'nurse' in auth.ref('$user.role')",
    },
  },
  otpVerifications: {
    allow: {
      view: "false",
      create: "true",
      update: "false",
      delete: "false",
    },
  },
} satisfies InstantRules;

export default rules;
