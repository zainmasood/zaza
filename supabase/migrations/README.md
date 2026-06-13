# Supabase Migrations

## Current state

Migrations `20260608145556` through `20260609154134` represent incremental schema evolution. Migration `20260609143140` consolidates the core schema but **cannot be applied on a blank database after earlier migrations** (duplicate `CREATE TABLE`).

Migration **`20260609160000_production_audit_fixes.sql`** must always be applied last. It:

- Normalizes ticket status `new` → `open`
- Fixes error intelligence aging rule
- Restricts `user_roles` management to `support_engineer` only

## Fresh install (recommended)

For a **new** Supabase project:

1. Apply migrations in chronological order through `20260609154134`
2. Apply `20260609160000_production_audit_fixes.sql`
3. Run `supabase gen types` to refresh TypeScript types

If `db reset` fails at `20260609143140`, the database already has tables from earlier migrations — skip the duplicate `CREATE TABLE` statements or apply only migrations after `20260609113000` on an existing June 8 schema.

## Squash roadmap

A single idempotent baseline migration is planned. Until then, treat `20260609160000` as the canonical post-audit schema patch.
