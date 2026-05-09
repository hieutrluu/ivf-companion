# CLAUDE.md

This file provides validation rules and critical development guidelines for the **IVF Companion** mobile app. The app is built on **InstantDB** (real-time, offline-first) + **Expo** (React Native).

> **Migration note:** The repo previously used Drizzle/Postgres + ORPC + Yboard auth (still present under `packages/db`, `packages/api`, `packages/auth`). Those are **legacy and unused** — the live app uses InstantDB. Do not write new code against the legacy packages; treat the schema/perms files in `apps/native/` as the single source of truth.

## Stack at a glance

- **Frontend:** React Native (Expo Router) under `apps/native/`
- **Backend / DB:** InstantDB (`@instantdb/react-native`) — schema + permissions live next to the app
- **Auth:** InstantDB magic-code email auth (`db.auth.sendMagicCode` / `signInWithMagicCode`)
- **State / sync:** `db.useQuery` (live) + `db.transact` (mutations) — no React Query, no ORPC

```
apps/native/
├── instant.schema.ts        # InstantDB entities + links (single source of truth)
├── instant.perms.ts         # Permission rules (CEL-style)
├── app/                     # expo-router screens
│   ├── _layout.tsx          # Root + AuthGate
│   └── (tabs)/
│       ├── Login.tsx        # Magic code email login
│       ├── index.tsx        # Home / IVF journey
│       ├── medications.tsx
│       ├── checklist.tsx
│       ├── journal.tsx
│       └── profile.tsx
└── src/
    ├── lib/db.ts            # InstantDB client (init({ appId, schema }))
    ├── components/          # Sidebar, MedicationBottomSheet, RequireAuth, etc.
    └── utils/
```

## Quick Reference (top priority)

1. **Plural entity names** — `medications`, `patientProfiles`, `checklistItems`. Never singular.
2. **Use `id()` from `@instantdb/react-native`** for new entity IDs — never `Crypto.randomUUID()`.
3. **No `any` types, no typecheck suppression.** Never use `// @ts-ignore`, `// @ts-expect-error`, `// @ts-nocheck`, `// eslint-disable`. Fix the type error at the source.
4. **No dev servers** — agent hooks handle builds. Only run `bun install`.
5. **All mutations go through `db.transact`** — never reach for HTTP/fetch/ORPC.
6. **Use links, not foreign-key fields.** Never store `patientId: text(...)` on an entity; instead use `.link({ patient: patientProfileId })`. Query with the link label (`patient.medications`).
7. **`db.useQuery` is live** — no manual invalidation. Remove leftover `queryClient.invalidateQueries` calls.
8. **Timestamps are numbers (`Date.now()`)**, not Date objects. `i.number().indexed()` for `createdAt` etc.
9. **Dates remain strings** (`YYYY-MM-DD`) for fields like `date`, `scheduledDate`, `startDate`. Times are `HH:MM` strings.
10. **Decimal fields are stored as strings** (`dosage`, `weightKg`, `temperatureCelsius`) for direct TextInput compatibility.
11. **Schema and perms are deployed via `instant-cli push`** — never hand-edit InstantDB internals.

## Authentication

InstantDB owns the entire auth lifecycle. The `_layout.tsx` mounts an `AuthGate` that calls `db.useAuth()` and redirects unauthenticated users to `(tabs)/Login`.

```ts
// Sign in
await db.auth.sendMagicCode({ email });
await db.auth.signInWithMagicCode({
  email,
  code,
  extraFields: { firstName, role: "patient", createdAt: Date.now() },
});

// Sign out
await db.auth.signOut();
```

- **Roles** live on `$users.role` (`"patient" | "nurse"`). Default new users to `"patient"` via `extraFields`.
- **`$users` is built-in** — never define a custom users table. Extra fields go on `$users` directly.

## Querying

```ts
const { user } = db.useAuth();

const { isLoading, data } = db.useQuery(
  user
    ? {
        $users: {
          $: { where: { id: user.id } },
          patientProfile: {
            medications: { logs: {} },
            symptomEntries: {},
            checklistCompletions: { item: {} },
          },
        },
      }
    : null,
);

const profile = data?.$users?.[0]?.patientProfile;
```

- **Pass `null` to `db.useQuery` when prerequisites (e.g. `user`) are not ready.** This avoids running an invalid query.
- **Nested includes pull linked entities** — prefer one big query over many small ones.
- **No filters on linked entities yet** — filter client-side after the query returns.

## Mutations

```ts
import { id } from "@instantdb/react-native";
import { db } from "@/src/lib/db";

await db.transact([
  db.tx.medications[id()]
    .update({
      name: "Gonal-F",
      dosage: "225",
      dosageUnit: "IU",
      frequency: "once_daily",
      route: "subcutaneous_injection",
      startDate: "2026-05-09",
      status: "active",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    })
    .link({ patient: profileId, createdBy: userId }),
]);
```

- **Always set `createdAt`/`updatedAt` to `Date.now()`** on insert; bump `updatedAt` on update.
- **Use `.link({...})` to wire relationships** — never write FK strings.
- **Bulk transact** — pass an array of ops to `db.transact` to atomically apply many writes.

## Schema rules

`apps/native/instant.schema.ts` is the single source of truth.

- Use `i.entity({...})` — fields: `i.string()`, `i.number()`, `i.boolean()`, with `.optional()`, `.indexed()`, `.unique()`.
- **Index every field used in `where` filters** — including `date`, `status`, `stage`, etc.
- **Define every relationship under `links`.** Pick `has: "one"` vs `has: "many"` carefully; mark `onDelete: "cascade"` for child rows that must die with the parent.
- **`$users` and `$files` are special** — extend with `extraFields` only; never wrap in a custom table.

## Permissions (`instant.perms.ts`)

Use CEL-style expressions. The most common building blocks:

- `auth.id != null` — any signed-in user
- `auth.id in data.ref('user.id')` — owner of this row (via the `user` link label)
- `'nurse' in auth.ref('$user.role')` — caller has the nurse role
- `auth.id in data.ref('patient.user.id')` — caller is the patient associated with this row

Default to **`auth.id != null`** for read; restrict **write** by ownership or role.

## Type generation

Use `InstaQLEntity` for typed entities:

```ts
import type { InstaQLEntity } from "@instantdb/react-native";
import type { AppSchema } from "@/instant.schema";

export type Medication = InstaQLEntity<AppSchema, "medications">;
export type PatientWithMeds = InstaQLEntity<
  AppSchema,
  "patientProfiles",
  { medications: { logs: {} } }
>;
```

Define these inline at the call site or in a small `src/lib/types.ts` — never duplicate field shapes by hand.

## Forbidden patterns

- ❌ `Crypto.randomUUID()` for entity IDs — use `id()` from InstantDB.
- ❌ Storing `patientId: text(...)` as a field — use a `.link({ patient })`.
- ❌ `useQuery(orpc.X.queryOptions())` / `useMutation(...)` — these are leftover from the ORPC era. Replace with `db.useQuery` / `db.transact`.
- ❌ `queryClient.invalidateQueries` — `db.useQuery` is live; nothing to invalidate.
- ❌ `useYboardAuth()` — replaced by `db.useAuth()`. Sign-in via magic code, not WorkOS.
- ❌ Importing from `@template/api`, `@template/auth`, or `@template/db` in `apps/native/`.
- ❌ Any `// @ts-ignore` / `// @ts-expect-error` / `// @ts-nocheck` / `// eslint-disable`. Fix the type error.
- ❌ `any` type. Use `InstaQLEntity`, generics, or `unknown` with narrowing.

## Environment variables

Mobile app reads at build time (Expo):

| Variable                     | Purpose                                  |
| ---------------------------- | ---------------------------------------- |
| `EXPO_PUBLIC_INSTANT_APP_ID` | InstantDB application ID (required)      |

Place in `apps/native/.env` for local dev. Use `EXPO_PUBLIC_` prefix only — anything else is dropped by Expo.

## Deploy / CLI

- **Push schema + perms:** `bunx instant-cli@latest push` (run from `apps/native/`).
- **Pull current schema:** `bunx instant-cli@latest pull`.
- **Yboard CLI** (optional, see `.claude/skills/yboard-cli/SKILL.md`) for build/deploy of the worker — InstantDB itself is hosted, so deploys mostly concern the static Expo export.

## Testing

No mandatory test scaffold yet. When adding tests, use `@testing-library/react-native` with `db` mocked via the `@instantdb/react-native` test utilities (or an in-memory init). Document the chosen pattern in this file once stabilised.

## Typecheck

Run typecheck only on files you touched:

```bash
bunx oxlint --type-check --type-aware --quiet \
  apps/native/instant.schema.ts \
  apps/native/src/lib/db.ts \
  apps/native/app/(tabs)/medications.tsx
```

Never run the project-wide lint without paths — it surfaces pre-existing issues in `packages/*` that are unrelated to your work.

## Legacy packages

`packages/db`, `packages/api`, `packages/auth`, `packages/test`, `packages/config` are kept for reference but are **not wired into the live app**. Do not extend them. If a question references "the schema", it means `apps/native/instant.schema.ts`. If asked to "add an entity", add it there + perms file + UI in `apps/native/app/`.

When safe to do so, these legacy packages can be deleted in a follow-up — but only after confirming nothing imports them.
