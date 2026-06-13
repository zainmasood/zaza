import { redirect } from "@tanstack/react-router";
import { getCurrentUser, getUserRoles } from "@/lib/auth/login.functions";
import type { AppRole } from "@/lib/roles";

export async function requireAuthenticatedUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw redirect({ to: "/auth" });
  }
  return user;
}

export async function getClientRoles(userId: string): Promise<AppRole[]> {
  return getUserRoles({ data: { userId } }) as Promise<AppRole[]>;
}

export async function requireRole(allowed: AppRole[]) {
  const user = await requireAuthenticatedUser();
  const roles = await getClientRoles(user.userId);
  const isAllowed = roles.some((role) => allowed.includes(role));
  if (!isAllowed) {
    throw redirect({ to: "/dashboard" });
  }
  return { user, roles };
}
