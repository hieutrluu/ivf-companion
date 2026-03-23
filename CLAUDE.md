# CLAUDE.md

This file provides validation rules and critical development guidelines for this repository.

## Quick Reference

### All platforms

1. **All schemas in packages/db/src/schema/ via drizzle-zod** - table, insert, select, update, form schemas all defined there
2. **Use PLURAL names** - users, customers, activities (not user, customer, activity)
3. **Use text() for IDs** - Client-generated for TanStack DB optimistic updates
4. **Use bulk operations** - insertMany, updateMany, deleteMany (not singular)
5. **No `any` types, no typecheck suppression** — NEVER use `any`. NEVER use `// @ts-ignore`, `// @ts-expect-error`, `// @ts-nocheck`, or `// eslint-disable` to suppress errors. Fix the type error instead.
6. **No dev servers** - Agent hooks handle builds automatically
7. **Use `import { z } from "zod/v4"`** - NEVER `import z from "zod"`. The v3-compat layer creates schemas incompatible with drizzle-zod (v4 internal), causing `_parseAsync is not a function` at runtime.
8. **Use callback overrides in drizzle-zod** - `(schema) => schema.optional()` NOT `z.date().optional()`. Direct Zod schemas fail typecheck due to v3/v4 class mismatch.
9. **Transform null→undefined** - Use callback overrides in createInsertSchema/createSelectSchema
10. **Use createDb() per request** - Never singleton db instances
11. **NEVER use `z.unknown()` or `z.any()` in schemas**.
12. **NEVER hand-write, modify, or delete migration files** - The `packages/db/drizzle/` folder is managed by `drizzle-kit generate` and `drizzle-kit migrate`. Never manually create, edit, or delete SQL, snapshot, or journal files — doing so will cause unexpected migration conflicts.
13. **Zero TODO comments** - Run `grep -rn "TODO" packages/ apps/web/src/ --include="*.ts" --include="*.tsx"` and verify no matches
14. **Write and run tests** - REQUIRED for every feature. Feature is NOT complete without test file created.
15. **NEVER gut tests to pass** - Fix the source code, not the test. Render-only tests are forbidden.
16. **Typecheck only YOUR files** — `bunx oxlint --type-check --type-aware --quiet path/to/file1.ts path/to/file2.tsx`. Pass only the files you created or modified. NEVER run `bunx oxlint` without file paths (project-wide lint catches pre-existing issues unrelated to your work). `--quiet` suppresses warnings (only errors shown). **Ignore `./+types/` import errors** (e.g., `import type { Route } from "./+types/_auth.{entity}"`) — these files are generated at runtime by React Router and do not exist during linting.
17. **Edit form schema MUST NOT include `id`** — `{entity}EditFormSchema = formSchema.partial()`. The Dialog adds the id after form submission. Including `id` causes silent failure: no id input → zodResolver rejects → onSubmit never fires.
18. **`form.handleSubmit` MUST pass `onInvalid` callback** — `form.handleSubmit(onValid, (errors) => console.error("Form validation errors:", errors))`. Without this, zodResolver rejections are SILENT — `onSubmit` never fires, no error is shown, and tests time out with no clue why.
19. **Router output schema MUST match DB return types** — `{entity}RouterOutputSchema` is a separate `z.object()` schema for `.output()`. EVERY column must match what the DB returns: `timestamp()` → `z.date()`, nullable `text()` → `z.string().nullable().optional()`, `text().notNull()` → `z.string()`. Wrong types cause "Output validation failed" and empty tables.
20. **Yboard CLI** — Before running any `yboard` command (sync, deploy, secrets, etc.), read `.claude/skills/yboard-cli/SKILL.md` to understand available commands and their usage.
21. **Build before deploy** — Run `bun run build` at the project root to build all packages inside `packages/` before running `yboard deploy`.
22. **Sandbox environment** — This project runs inside a sandbox. Authentication is handled automatically. The `login`, `logout`, `init`, and `setup` commands are NOT available. Only use commands documented in `.claude/skills/yboard-cli/SKILL.md`.

### Web only (`apps/web/`)

23. **React Router types** - `import type { Route } from "./+types/entity"`
24. **Create/Edit via Form in Dialog** - No separate routes for create/edit pages
25. **NEVER use `fetchCustomResources`** - Only `files.ts` and `users.ts` use it. All new routers use `createDb()`.
26. **New collections go in `custom/`** - `query-collections/built-in/` is ONLY for `users` and `files`.
27. **Column actions pass `row.original` (full object)** - NEVER `row.original.id`. Route handlers (`handleEdit`, `handleDeleteClick`) expect the full item object. Never use `confirm()` — use `table.options.meta?.delete` which opens an AlertDialog.
28. **Form edit uses `collection.update(id, draftFn)`** - NEVER `collection.updateMany({ where, data })`. TanStack DB collections do not have an `updateMany` method with that signature.
29. **NEVER use `.toBeInTheDocument()` in tests** - `@testing-library/jest-dom` is NOT installed. Use `screen.getByText()` inside `waitFor` (throws if not found) or `expect(el).toBeDefined()`.

---

## Adding a Platform

This monorepo supports multiple app platforms under `apps/`. To add a platform to an existing project:

- **`yboard add web`** — adds the web app (React Router v7) to `apps/web/`
- **`yboard add mobile`** — adds the mobile app (React Native / Expo) to `apps/native/`

### Using Catalog Dependencies

The root `package.json` defines a `catalog` with shared dependency versions. In any app under `apps/`, use `catalog:` in its `package.json` to pin to the shared version:

```json
{
  "dependencies": {
    "react": "catalog:",
    "zod": "catalog:",
    "drizzle-orm": "catalog:"
  }
}
```

This ensures all apps and packages use consistent dependency versions. All packages in `packages/` (db, api, auth, etc.) are available as workspace dependencies — reference them with `"@template/db": "workspace:*"` etc.

## Platform Detection

Before executing platform-specific tasks, check which platforms are installed:

- **Web**: `apps/web/` exists
- **Mobile**: `apps/native/` exists
- **Template-only**: neither exists (only `packages/`)

### Platform-agnostic layers (always available)

- `packages/db/` — Database schemas (schema-gen skill)
- `packages/api/` — ORPC API routers (api-router skill)
- `packages/auth/` — Server-side auth wrapper (uses `@yboard/auth-web` npm package)
- `packages/config/`

### Web platform (`apps/web/`)

React Router v7 frontend with TanStack DB for real-time sync. Most skills are **web-only** — they generate files into `apps/web/`. Do NOT run these skills if `apps/web/` does not exist:

- query-collections, handle-views, table-customization, create-crud-app-template

The web ORPC client (`apps/web/src/utils/orpc.ts`) calls the API via `/api/rpc` on the same origin. It uses a typed `AppRouterClient` imported from `@template/api`.

### Mobile platform (`apps/native/`)

React Native / Expo app. The mobile worker serves both the Expo web export (static assets) and the API at `/rpc` on the same domain — same pattern as the web platform.

**Worker architecture** (`apps/native/worker.ts`):
- Single Cloudflare Worker handles both static assets and API
- API routes mounted at `/rpc` via Hono + `RPCHandler` (same routers as web from `packages/api/`)
- Static assets served by `expo-adapter-workers` for all other paths
- Built by `build-worker.ts` (esbuild), bundles all API dependencies
- Do NOT delete `worker.ts` or `build-worker.ts`

**ORPC client setup** (`apps/native/src/utils/query-client.ts`):

```typescript
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const queryClient = new QueryClient({ ... });

export const link = new RPCLink({
  url: `${process.env.EXPO_PUBLIC_WEB_URL}/rpc`,
  headers: async () => {
    if (Platform.OS === "web") return {};
    const stored = await SecureStore.getItemAsync("yboard-session");
    if (!stored) return {};
    const cookies = JSON.parse(stored);
    const cookieStr = Object.entries(cookies)
      .filter(([_, v]) => v?.value)
      .map(([k, v]) => `${k}=${v.value}`)
      .join("; ");
    return cookieStr ? { Cookie: cookieStr } : {};
  },
});

export const client = createORPCClient(link);
export const orpc = createTanstackQueryUtils(client);
```

**Key differences from web:**

- Calls the **deployed mobile worker** (`EXPO_PUBLIC_WEB_URL/rpc`) — same domain serves both app and API
- Session cookies from `expo-secure-store` are attached to every ORPC request
- Uses `@tanstack/react-query` directly (NOT TanStack DB — no real-time sync)
- Uses `orpc` utils for query keys/options: `orpc.{entity}.selectAll.queryOptions()`
- Auth via `@yboard/auth-mobile` + WorkOS (cookie-based sealed sessions)
- Environment variables are `EXPO_PUBLIC_*` (injected at build time by Expo)
- During dev (`yboard dev`), API calls go to the **deployed** backend (deploy first, then dev)

**Required env vars for mobile** (validated in `_layout.tsx`):

- `EXPO_PUBLIC_WORKOS_CLIENT_ID` — WorkOS OAuth client ID
- `EXPO_PUBLIC_ORGANIZATION_ID` — Organization ID
- `EXPO_PUBLIC_WEB_URL` — Base URL of the deployed mobile worker (serves both app and API)
- `EXPO_PUBLIC_API_HOSTNAME` — API hostname for auth
- `EXPO_PUBLIC_APP_ID` — Application ID

**Mobile data fetching pattern:**

```typescript
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/src/utils/query-client";

// In a component:
const { data, isLoading } = useQuery(orpc.{entity}.selectAll.queryOptions());
```

---

**See package-specific docs:** `packages/db/CLAUDE.md` | `packages/api/CLAUDE.md` | `apps/web/CLAUDE.md` (if web) | `apps/native/` (if mobile)

## ⚠️ CRITICAL: Complete Feature Implementation Required

**For ALL new feature requests, implement the complete fullstack feature in this order:**

### Shared steps (all platforms)

1. **Database Layer** → `packages/db/CLAUDE.md`
2. **API Layer** → `packages/api/CLAUDE.md`

### Web steps (only if `apps/web/` exists)

3. **Frontend Layer** → `apps/web/CLAUDE.md`
4. **Write test FIRST** → Create `packages/test/src/[entity].test.tsx` before customizing generated source files. The test defines the UI contract (button labels, field names) that the implementation must match.
5. **Run `cd packages/test && bun drizzle-kit generate`** before running tests to generate DB migrations.

> If `apps/web/` does not exist, skip steps 3-5 and the web-specific files in the verification table below.

### File Count Verification

For N entities, you MUST create (unless user says otherwise):

#### Shared files (all platforms)

| Layer  | Location                    | Purpose                                      |
| ------ | --------------------------- | -------------------------------------------- |
| Schema | `packages/db/src/schema/`   | Table schema only (Drizzle ORM)              |
| Router | `packages/api/src/routers/` | ORPC CRUD handlers (imports schemas from db) |

#### Web-only files (skip if `apps/web/` does not exist)

| Layer               | Location                                                                   | Purpose                                                           |
| ------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Collection          | `apps/web/src/query-collections/custom/`                                   | TanStack DB query collection                                      |
| List Route          | `apps/web/src/routes/_auth.[entity].tsx`                                   | DataTable + create dialog trigger                                 |
| Detail Route        | `apps/web/src/routes/_auth.[entity]_.$id.tsx`                              | View existing item + edit dialog                                  |
| Dialog              | `apps/web/src/components/ui/data-table/custom/[entity]/[Entity]Dialog.tsx` | Create/edit modal wrapper                                         |
| Form                | `apps/web/src/components/ui/data-table/custom/[entity]/[Entity]Form.tsx`   | Create/edit form fields (used in Dialog)                          |
| Columns             | `apps/web/src/components/ui/data-table/custom/[entity]/[Entity]Column.tsx` | DataTable column definitions                                      |
| Index               | `apps/web/src/components/ui/data-table/custom/[entity]/index.ts`           | Barrel exports                                                    |
| **Integrated Test** | `packages/test/src/[entity].test.tsx`                                      | Full-chain: real PGlite DB + real useLiveQuery + UI via fireEvent |

**Before marking complete (web):** Did I create 10 files × N entities (9 source + 1 test)?
**Before marking complete (no web):** Did I create 2 files × N entities (schema + router)?

### ⚠️ CRITICAL: UI Pattern for Create/Edit (Web Only)

**Creating and editing entities uses Form inside Dialog, NOT separate routes.**

```
┌─────────────────────────────────────────────────────────────┐
│  List Route (_auth.[entity].tsx)                            │
│  ├── DataTable (displays all items)                         │
│  ├── "Create" button → opens Dialog with Form (create mode) │
│  └── Row click → navigates to Detail Route                  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  Detail Route (_auth.[entity]_.$id.tsx)                     │
│  ├── Displays single item details                           │
│  ├── "Edit" button → opens Dialog with Form (edit mode)     │
│  └── "Delete" button → confirmation dialog                  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  Dialog + Form (reusable for both create and edit)          │
│  ├── Dialog: modal wrapper with title                       │
│  └── Form: actual input fields, validation, submit          │
└─────────────────────────────────────────────────────────────┘
```

**Key points:**

- NO separate `/[entity]/new` or `/[entity]/$id/edit` routes
- Form component is reused for both create and edit operations
- Dialog handles the modal UI and mode switching (create vs edit)
- Form handles field rendering, validation, and submission

### ⚠️ CRITICAL: drizzle-zod Schema Pattern (Single Source of Truth)

**ALL schemas are derived from the Drizzle table definition using drizzle-zod and live in `packages/db/src/schema/`.** Routers, collections, and forms all import from `@template/db/schema`.

| Schema               | Location                             | How Generated                                 | Purpose                                             |
| -------------------- | ------------------------------------ | --------------------------------------------- | --------------------------------------------------- |
| Table Schema         | `packages/db/src/schema/{entity}.ts` | `pgTable(...)`                                | Drizzle table definition                            |
| Insert Schema        | `packages/db/src/schema/{entity}.ts` | `createInsertSchema(table)`                   | Bulk insert validation                              |
| Select Schema        | `packages/db/src/schema/{entity}.ts` | `createSelectSchema(table)`                   | Collection schema validation                        |
| Update Schema        | `packages/db/src/schema/{entity}.ts` | `selectSchema.partial().required({id})`       | Bulk update validation                              |
| Form Schema          | `packages/db/src/schema/{entity}.ts` | `insertSchema.omit({id,createdAt,updatedAt})` | Create form validation                              |
| Edit Form Schema     | `packages/db/src/schema/{entity}.ts` | `formSchema.partial()` — **NO `id`**          | Edit form validation (Dialog adds id)               |
| Router Output Schema | `packages/db/src/schema/{entity}.ts` | `z.object({...})` with DB return types        | Router `.output()` — uses `z.date()` for timestamps |

```typescript
// ✅ CORRECT - All schemas defined in packages/db/src/schema/{entity}.ts using drizzle-zod
import { z } from "zod/v4"; // ⚠️ NEVER import from "zod" — v3-compat breaks ORPC .output()

export const {entity} = pgTable("{entity}", { id: text("id").primaryKey(), ... });
export const insert{Entity}Schema = createInsertSchema({entity}, {
  nullableCol: (schema) => schema.optional(), // callback override for nullable columns
});
export const select{Entity}Schema = createSelectSchema({entity}, {
  nullableCol: (schema) => schema.optional(),
});
export const update{Entity}Schema = select{Entity}Schema.partial().required({ id: true });
export const {entity}FormSchema = insert{Entity}Schema.omit({ id: true, createdAt: true, updatedAt: true });

// ⚠️ Edit form schema MUST NOT include `id` — Dialog adds id after form submission.
// Including id causes SILENT form failure: no id input → zodResolver rejects → onSubmit never fires.
export const {entity}EditFormSchema = {entity}FormSchema.partial();

// ⚠️ Router output schema — think about what the DATABASE returns:
//   timestamp columns → Date objects (NOT strings), nullable columns → .nullable().optional()
export const {entity}RouterOutputSchema = z.object({
  id: z.string(),
  name: z.string(),                              // text().notNull() → z.string()
  description: z.string().nullable().optional(),  // text() (nullable) → .nullable().optional()
  userId: z.string().nullable().optional(),       // text() (nullable) → .nullable().optional()
  createdAt: z.date(),                            // timestamp() → z.date() NOT z.string()
  updatedAt: z.date(),                            // timestamp() → z.date() NOT z.string()
});
```

### Entity Verification Checklist

#### Shared checks (all platforms)

- [ ] Schema exists + exported in `packages/db/src/schema/index.ts`
- [ ] **All schemas use drizzle-zod** — `insert{Entity}Schema`, `update{Entity}Schema`, `{entity}FormSchema`, `{entity}EditFormSchema`, `{entity}RouterOutputSchema` defined in the schema file
- [ ] **`{entity}EditFormSchema` does NOT include `id`** — derived from `formSchema.partial()` (Dialog adds id)
- [ ] **`{entity}RouterOutputSchema` uses `z.date()` for timestamps** — NOT `z.string()` (DB returns Date objects)
- [ ] **`{entity}RouterOutputSchema` uses `.nullable().optional()` for ALL nullable columns** — every column without `.notNull()` must have `.nullable().optional()` in the output schema
- [ ] **Router imports schemas** from `@template/db/schema` (NOT manually defined with `z.object()`)
- [ ] **Router uses `.output({entity}RouterOutputSchema)`** on `selectAll` and `selectById`
- [ ] Router exists + registered in `packages/api/src/routers/index.ts`
- [ ] Zero `// TODO` comments - Run `grep -rn "TODO" packages/ apps/web/src/ --include="*.ts" --include="*.tsx"` first
- [ ] **Zero `any` types** — Run `grep -rn ": any\|as any\|<any>" <your-files>` and verify no matches
- [ ] **Zero typecheck suppression comments** — Run `grep -rn "@ts-ignore\|@ts-expect-error\|@ts-nocheck\|eslint-disable" <your-files>` and verify no matches
- [ ] Type checked with `bunx oxlint --type-check --type-aware --quiet <your-files>`

#### Web-only checks (skip if `apps/web/` does not exist)

- [ ] **Form imports `{entity}FormSchema`** from `@template/db/schema` (NOT defined inline)
- [ ] Collection exists in `apps/web/src/query-collections/custom/`
- [ ] List route exists: `apps/web/src/routes/_auth.[entity].tsx`
- [ ] Detail route exists: `apps/web/src/routes/_auth.[entity]_.$id.tsx`
- [ ] Dialog component exists: `[Entity]Dialog.tsx` (modal wrapper for create/edit)
- [ ] Form component exists: `[Entity]Form.tsx` (fields for create/edit - used inside Dialog)
- [ ] Columns definition exists: `[Entity]Column.tsx` (DataTable columns)
- [ ] Index export exists: `apps/web/src/components/ui/data-table/custom/[entity]/index.ts`
- [ ] Route added to sidebar in `apps/web/src/components/app-sidebar.tsx`
- [ ] **Both list and detail routes export a `loader`** returning `{ user: auth.user }` — without this `userId` is `undefined` and inserts fail schema validation silently
- [ ] Integrated test exists: `packages/test/src/[entity].test.tsx` and passes
- [ ] **All 3 CRUD tests exist** — run `grep -c "test(\"create\|test(\"update\|test(\"delete" packages/test/src/[entity].test.tsx` and verify output is **3**

## Validation Rules (Top Priority)

### 1. No `any` Types and No Typecheck Suppression — Zero Tolerance

**`any` type is FORBIDDEN.** Use ORPC-provided types (`import type { Inputs, Outputs } from "@template/api/types"`), proper interfaces, generics, or `unknown` with type narrowing.

**Typecheck suppression comments are FORBIDDEN.** The following are NEVER allowed:

- `// @ts-ignore`
- `// @ts-expect-error`
- `// @ts-nocheck`
- `// eslint-disable`
- `// eslint-disable-next-line`
- `/* eslint-disable */`

The GOAL of running typecheck is to find and **fix** all type errors. Suppressing errors with `any` or ignore comments hides bugs and defeats the purpose of type safety. If a type error is difficult to resolve, fix the source of the type mismatch — do not suppress it.

### 2. No Dev Servers

Agent hooks handle builds automatically. Only run `bun install`.

### 3. React Router v7 Type Imports (Web Only)

```typescript
// ✅ REQUIRED
import type { Route } from "./+types/employees";

// ❌ FORBIDDEN (relative path)
import type { Route } from "../+types/employees";
```

## ⚠️ CRITICAL: Plural-Only Naming Convention

**ALL entity names MUST use PLURAL form consistently across ALL layers.**

This convention prevents confusion and ensures consistency throughout the codebase.

### All platforms

| Layer             | Input Name        | Example                                 |
| ----------------- | ----------------- | --------------------------------------- |
| **DB Table name** | `customers`       | `pgTable("customers", ...)`             |
| **Schema export** | `customers`       | `export const customers = pgTable(...)` |
| **Router export** | `customersRouter` | `export const customersRouter = {...}`  |

### Web only

| Layer                 | Input Name            | Example                                  |
| --------------------- | --------------------- | ---------------------------------------- |
| **Collection export** | `customersCollection` | `export const customersCollection = ...` |
| **Dialog export**     | `CustomersDialog`     | `export function CustomersDialog(...)`   |
| **Form export**       | `CustomersForm`       | `export function CustomersForm(...)`     |
| **Columns export**    | `customersColumns`    | `export const customersColumns = [...]`  |

**For schema and router patterns**, refer to other existing entities like `users` or `customers` in `packages/db/src/schema/` and `packages/api/src/routers/`.

## Testing

### Web testing

**⚠️ ZERO TOLERANCE: Tests are NOT optional.**

Every web feature MUST include a single integrated test file at `packages/test/src/{entity}.test.tsx`. Creating the test is mandatory — the feature is NOT complete without it.

**You MUST use the Read tool to read `packages/test/CLAUDE.md` in full BEFORE writing any test code.** The test infrastructure has project-specific requirements (mock ordering, spy targets, HappyDOM constraints) that cannot be guessed.

#### Running Tests

**⚠️ CRITICAL: Typecheck MUST pass BEFORE running tests — this is non-negotiable**

Typecheck is **MANDATORY and BLOCKING**. Do NOT run tests without fixing all typecheck errors first. Missing imports, missing components, and type errors will cause confusing test failures that are hard to diagnose.

```bash
# Step 1: ALWAYS typecheck YOUR files FIRST (pass only files you created/modified)
bunx oxlint --type-check --type-aware --quiet packages/db/src/schema/{entity}.ts packages/api/src/routers/{entity}.ts apps/web/src/routes/_auth.{entity}.tsx apps/web/src/routes/_auth.{entity}_.\$id.tsx apps/web/src/components/ui/data-table/custom/{entity}/*.tsx apps/web/src/query-collections/custom/{entity}.ts

# Step 2: Fix ALL errors before proceeding

# Step 3: THEN run tests
cd packages/test && bun test src/{entity}.test.tsx
```

Tests MUST pass before a feature is considered complete.

### Mobile testing

Mobile testing guidelines are not yet established. Follow standard React Native / Expo testing practices.

## Environment Variables

Access: `import { env } from "@template/auth"`

| Variable       | Description                |
| -------------- | -------------------------- |
| `YB_URL`       | App URL                    |
| `DATABASE_URL` | Database connection string |

### Mobile-specific env vars

Environment variables for mobile use the `EXPO_PUBLIC_*` prefix and are injected at build time by Expo. See the [Mobile platform](#mobile-platform-appsnative) section for the full list.

## Troubleshooting

### Web

- **Missing `./+types/`**: Wait for agent hooks (do not run `bun run typecheck`).
- **Sync errors**: Verify `id` field is present in schemas and query keys.

### All platforms

- **Env errors**: Check `app/env.ts`.
