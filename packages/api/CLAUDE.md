# ⚠️ LEGACY — Do not extend

This package was the ORPC API layer for the previous architecture. The app has been migrated to **InstantDB**, which removes the need for a server-side API for CRUD — the client talks to InstantDB directly via `db.useQuery` / `db.transact`.

- Do **not** add new routers here.
- Do **not** import from `@template/api` in `apps/native/`.
- This directory is kept on disk only because nothing has been deleted yet. It can be removed in a follow-up cleanup once a final check confirms no imports remain.

For the live conventions, see the root `CLAUDE.md`.
