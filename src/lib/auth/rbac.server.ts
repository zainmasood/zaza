import { and, eq } from "drizzle-orm";
import type { getDb } from "@/lib/db/client";
import { profiles, userRoles, assignments } from "@/lib/db/schema";
import type { AppRole } from "@/lib/types/database";

type Db = ReturnType<typeof getDb>;

export async function fetchUserRoles(db: Db, userId: string): Promise<AppRole[]> {
  const rows = db
    .select({ role: userRoles.role })
    .from(userRoles)
    .where(eq(userRoles.userId, userId))
    .all();
  return rows.map((r) => r.role as AppRole);
}

export function hasRole(roles: AppRole[], role: AppRole): boolean {
  return roles.includes(role);
}

export async function currentEngineerId(db: Db, userId: string): Promise<string | null> {
  const profile = db
    .select({ engineerId: profiles.engineerId })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .get();
  return profile?.engineerId ?? null;
}

export function assertSupportRole(roles: AppRole[]): void {
  if (!roles.includes("support_engineer")) {
    throw new Error("ليس لديك صلاحية لتنفيذ هذا الإجراء");
  }
}

export function assertSupportOrManagerRole(roles: AppRole[]): void {
  if (!roles.includes("support_engineer") && !roles.includes("manager")) {
    throw new Error("ليس لديك صلاحية لتنفيذ هذا الإجراء");
  }
}

export async function assertCanAccessAssignment(
  db: Db,
  userId: string,
  roles: AppRole[],
  assignmentId: string,
) {
  const assignment = db
    .select({
      id: assignments.id,
      engineerId: assignments.engineerId,
      ticketId: assignments.ticketId,
    })
    .from(assignments)
    .where(eq(assignments.id, assignmentId))
    .get();

  if (!assignment) throw new Error("المهمة غير موجودة");

  if (roles.includes("support_engineer") || roles.includes("manager")) {
    return {
      id: assignment.id,
      engineer_id: assignment.engineerId,
      ticket_id: assignment.ticketId,
    };
  }

  const engineerId = await currentEngineerId(db, userId);
  if (!engineerId || engineerId !== assignment.engineerId) {
    throw new Error("ليست لديك صلاحية الوصول لهذه المهمة");
  }

  return {
    id: assignment.id,
    engineer_id: assignment.engineerId,
    ticket_id: assignment.ticketId,
  };
}

export async function canAccessAttachmentPath(
  db: Db,
  userId: string,
  roles: AppRole[],
  filePath: string,
): Promise<boolean> {
  if (roles.includes("support_engineer") || roles.includes("manager")) return true;

  const engineerId = await currentEngineerId(db, userId);
  if (!engineerId) return false;

  const normalized = filePath.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.includes(`engineers/${engineerId}/`)) return true;

  const assignmentId = normalized.match(/^assignment\/([^/]+)\//)?.[1];
  if (!assignmentId) return false;

  const assignment = db
    .select({ id: assignments.id })
    .from(assignments)
    .where(and(eq(assignments.id, assignmentId), eq(assignments.engineerId, engineerId)))
    .get();

  return Boolean(assignment);
}
