import { createMiddleware } from "@tanstack/react-start";
import { verifySessionToken, getSessionTokenFromCookie } from "@/lib/auth/session";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { profiles, users } from "@/lib/db/schema";
import { getUserRoles } from "@/lib/phase2/shared";
import type { AppRole } from "@/lib/roles";

export interface AuthContext {
  db: ReturnType<typeof getDb>;
  userId: string;
  roles: AppRole[];
}

export const requireAuth = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const token = getSessionTokenFromCookie();
  if (!token) {
    throw new Error("Unauthorized: No session token");
  }

  const session = await verifySessionToken(token);
  if (!session) {
    throw new Error("Unauthorized: Invalid or expired session");
  }

  const db = getDb();
  const user = db.select({ id: users.id }).from(users).where(eq(users.id, session.userId)).get();
  if (!user) {
    throw new Error("Unauthorized: User no longer exists");
  }

  const profile = db
    .select({ isActive: profiles.isActive })
    .from(profiles)
    .where(eq(profiles.id, session.userId))
    .get();
  if (profile && profile.isActive === 0) {
    throw new Error("Unauthorized: User account is inactive");
  }

  const roles = await getUserRoles(db, session.userId);

  return next({
    context: {
      db,
      userId: session.userId,
      roles,
    } satisfies AuthContext,
  });
});
