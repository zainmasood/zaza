import type { getDb } from "@/lib/db/client";
import { auditLogs } from "@/lib/db/schema";

type Db = ReturnType<typeof getDb>;

export function logSensitiveAction(
  db: Db,
  params: {
    userId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    details?: Record<string, unknown>;
  },
) {
  db.insert(auditLogs)
    .values({
      id: crypto.randomUUID(),
      userId: params.userId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      details: JSON.stringify(params.details ?? {}),
    })
    .run();
}
