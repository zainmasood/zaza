import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users, profiles as profileTable, userRoles as userRolesTable } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword } from "./password";
import {
  createSessionToken,
  clearSessionCookie,
  setSessionCookie,
  getSessionTokenFromCookie,
  verifySessionToken,
} from "./session";
import { requireAuth } from "@/lib/db/middleware";
import { checkRateLimit } from "@/lib/rate-limit.server";

const GENERIC_ERROR = "بيانات الدخول غير صحيحة";

const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(255),
  password: z.string().min(1).max(255),
});

export const login = createServerFn({ method: "POST" })
  .inputValidator((input) => loginSchema.parse(input))
  .handler(async ({ data }) => {
    const identifier = data.identifier.trim().toLowerCase();
    const rateKey = `login:${identifier}`;

    if (!checkRateLimit(rateKey, 10, 60_000)) {
      throw new Error(GENERIC_ERROR);
    }

    const db = getDb();
    const user = db
      .select({
        id: users.id,
        email: users.email,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.email, identifier))
      .get();

    const lookupUser = user
      ? user
      : (() => {
          const profile = db
            .select({ email: profileTable.email })
            .from(profileTable)
            .where(eq(profileTable.phone, identifier))
            .get();
          if (!profile?.email) return null;
          return db
            .select({
              id: users.id,
              email: users.email,
              passwordHash: users.passwordHash,
            })
            .from(users)
            .where(eq(users.email, profile.email))
            .get();
        })();

    if (!lookupUser) throw new Error(GENERIC_ERROR);

    const valid = await verifyPassword(data.password, lookupUser.passwordHash);
    if (!valid) throw new Error(GENERIC_ERROR);

    const token = await createSessionToken(lookupUser.id, lookupUser.email);
    setSessionCookie(token);
    return { userId: lookupUser.id, email: lookupUser.email };
  });

export const logout = createServerFn({ method: "POST" }).handler(async () => {
  clearSessionCookie();
  return { success: true };
});

export const getCurrentUser = createServerFn({ method: "GET" }).handler(async () => {
  const token = getSessionTokenFromCookie();
  if (!token) return null;
  const session = await verifySessionToken(token);
  if (!session) return null;
  return { userId: session.userId, email: session.email };
});

export const getUserRoles = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .validator((input: { userId?: string } | undefined) => input ?? {})
  .handler(async ({ context }) => {
    const rows = context.db
      .select({ role: userRolesTable.role })
      .from(userRolesTable)
      .where(eq(userRolesTable.userId, context.userId))
      .all();
    return rows.map((r) => r.role);
  });
