import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db/client";
import { userRoles } from "@/lib/db/schema";
import type { AppRole } from "@/lib/types/database";

type Db = ReturnType<typeof getDb>;

export async function getUserRoles(db: Db, userId: string): Promise<AppRole[]> {
  const rows = db
    .select({ role: userRoles.role })
    .from(userRoles)
    .where(eq(userRoles.userId, userId))
    .all();
  return rows.map((r) => r.role as AppRole);
}

export function getPrimaryRole(roles: AppRole[]): AppRole | null {
  if (roles.includes("support_engineer")) return "support_engineer";
  if (roles.includes("manager")) return "manager";
  if (roles.includes("field_engineer")) return "field_engineer";
  return roles[0] ?? null;
}
