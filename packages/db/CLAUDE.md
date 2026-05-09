# ⚠️ LEGACY — Do not extend

This package was the Drizzle/Postgres database layer for the previous architecture. The app has been migrated to **InstantDB**; the live schema lives at `apps/native/instant.schema.ts`.

- Do **not** add new entities or routers here.
- Do **not** import from `@template/db` in `apps/native/` — InstantDB owns data access.
- This directory is kept on disk only because nothing has been deleted yet. It can be removed in a follow-up cleanup once a final check confirms no imports remain.

For the live conventions, see the root `CLAUDE.md`.
