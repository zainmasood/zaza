import { eq, desc } from "drizzle-orm";
import type { getDb } from "@/lib/db/client";
import { engineers } from "@/lib/db/schema";
import { mapEngineer } from "@/lib/db/mappers";

type Db = ReturnType<typeof getDb>;

export function listEngineers(db: Db) {
  return db.select().from(engineers).orderBy(desc(engineers.createdAt)).all().map(mapEngineer);
}

export function listEngineerAvailability(db: Db) {
  return db
    .select({ id: engineers.id, availabilityStatus: engineers.availabilityStatus })
    .from(engineers)
    .all();
}

export function saveEngineer(
  db: Db,
  data: {
    id?: string;
    name: string;
    phone?: string | null;
    whatsapp?: string | null;
    email?: string | null;
    governorate?: string | null;
    city?: string | null;
    specialization?: string | null;
    type: string;
    availability_status: string;
    notes?: string | null;
  },
) {
  const values = {
    name: data.name,
    phone: data.phone ?? null,
    whatsapp: data.whatsapp ?? null,
    email: data.email ?? null,
    governorate: data.governorate ?? null,
    city: data.city ?? null,
    specialization: data.specialization ?? null,
    type: data.type,
    availabilityStatus: data.availability_status,
    notes: data.notes ?? null,
  };

  if (data.id) {
    db.update(engineers)
      .set({ ...values, updatedAt: new Date().toISOString().replace("T", " ").slice(0, 19) })
      .where(eq(engineers.id, data.id))
      .run();
    return { id: data.id };
  }

  const id = crypto.randomUUID();
  db.insert(engineers)
    .values({ id, ...values })
    .run();
  return { id };
}
