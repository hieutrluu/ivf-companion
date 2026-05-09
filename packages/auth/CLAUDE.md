# ⚠️ LEGACY — Do not extend

This package wrapped `@yboard/auth-web` (WorkOS) for the previous architecture. The app has been migrated to **InstantDB magic-code email auth**.

- Authentication now lives entirely in `db.auth.*` (`sendMagicCode`, `signInWithMagicCode`, `signOut`) and `db.useAuth()` from `@instantdb/react-native`.
- Do **not** import from `@template/auth` in `apps/native/`.
- This directory is kept on disk only because nothing has been deleted yet. It can be removed in a follow-up cleanup once a final check confirms no imports remain.

For the live conventions, see the root `CLAUDE.md`.
