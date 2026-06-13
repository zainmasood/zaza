import { eq, desc } from "drizzle-orm";
import type { getDb } from "@/lib/db/client";
import { profiles } from "@/lib/db/schema";
import { mapProfile } from "@/lib/db/mappers";

type Db = ReturnType<typeof getDb>;

export function getProfileById(db: Db, userId: string) {
  const row = db.select().from(profiles).where(eq(profiles.id, userId)).get();
  return row ? mapProfile(row) : null;
}

export function ensureProfile(db: Db, userId: string) {
  const existing = getProfileById(db, userId);
  if (existing) return existing;

  db.insert(profiles).values({ id: userId, fullName: "مستخدم جديد" }).run();

  return getProfileById(db, userId)!;
}

export function listProfilesForLink(db: Db) {
  return db.select().from(profiles).orderBy(desc(profiles.createdAt)).all().map(mapProfile);
}

export function linkEngineerToProfile(db: Db, profileId: string, engineerId: string) {
  db.update(profiles).set({ engineerId }).where(eq(profiles.id, profileId)).run();
}

export function getProfileEmailByPhone(db: Db, phone: string): string | null {
  const row = db
    .select({ email: profiles.email })
    .from(profiles)
    .where(eq(profiles.phone, phone))
    .get();
  return row?.email?.toLowerCase() ?? null;
}
