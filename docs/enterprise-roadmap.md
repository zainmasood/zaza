# Enterprise Roadmap — Energie Connect

## Multi-tenant foundation

### Schema design

```sql
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  plan_tier TEXT NOT NULL DEFAULT 'standard',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add to all operational tables:
-- organization_id UUID NOT NULL REFERENCES public.organizations(id)
```

### RLS pattern

```sql
CREATE POLICY tenant_isolation ON public.tickets
FOR ALL TO authenticated
USING (organization_id = (auth.jwt() ->> 'organization_id')::uuid);
```

### JWT custom claims

- `organization_id` set at login via Supabase Auth hook
- Tenant admin role: `tenant_admin` scoped to single org

## SLA engine

| Column            | Table     | Purpose                      |
| ----------------- | --------- | ---------------------------- |
| `sla_due_at`      | `tickets` | Response/resolution deadline |
| `sla_breached_at` | `tickets` | When SLA was missed          |
| `priority`        | `tickets` | Drives SLA duration matrix   |

### SLA matrix (example)

| Priority | First response | Resolution |
| -------- | -------------- | ---------- |
| critical | 1 hour         | 4 hours    |
| high     | 4 hours        | 24 hours   |
| medium   | 8 hours        | 72 hours   |
| low      | 24 hours       | 7 days     |

### Automation

- Cron job / edge function: scan `sla_due_at < now()` and `status NOT IN ('closed','resolved_remote')`
- Insert `error_intelligence_alerts` + `notifications` on breach
- Escalate to manager role after 2x SLA duration

## Offline sync architecture

```
Field Task UI
  → IndexedDB (drafts + bundle cache + upload queue)
  → Service Worker (background sync when online)
  → Supabase Storage (signed URLs)
  → Server functions (submitAssignmentFieldReportWorkflow)
```

### Key components

1. **Dexie.js** or raw IndexedDB for structured offline store
2. **Workbox** service worker for asset caching
3. **Background Sync API** for report queue retry with exponential backoff
4. **Conflict resolution**: server-wins for status; merge for notes with timestamp

## Implementation phases

| Phase | Duration | Deliverables                                               |
| ----- | -------- | ---------------------------------------------------------- |
| 1     | 30 days  | `organization_id` on core tables, tenant RLS, branch table |
| 2     | 60 days  | SLA columns, aging alerts, escalation rules                |
| 3     | 90 days  | Offline IndexedDB + SW, signed URL uploads                 |
| 4     | 120 days | Self-service tenant onboarding, Stripe billing             |
