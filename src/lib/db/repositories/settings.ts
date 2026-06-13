import { eq, asc } from "drizzle-orm";
import type { getDb } from "@/lib/db/client";
import { systemOptions } from "@/lib/db/schema";
import { mapSystemOption } from "@/lib/db/mappers";

type Db = ReturnType<typeof getDb>;

export function getSystemOptions(db: Db) {
  return db
    .select()
    .from(systemOptions)
    .orderBy(asc(systemOptions.group), asc(systemOptions.sortOrder), asc(systemOptions.label))
    .all()
    .map(mapSystemOption);
}

export function saveSystemOption(
  db: Db,
  data: {
    id?: string;
    group: string;
    label: string;
    value: string;
    parent_value?: string | null;
    sort_order?: number;
    is_active?: boolean;
  },
) {
  const values = {
    group: data.group,
    label: data.label,
    value: data.value,
    parentValue: data.parent_value ?? null,
    sortOrder: data.sort_order ?? 0,
    isActive: data.is_active !== false ? 1 : 0,
  };

  if (data.id) {
    db.update(systemOptions)
      .set({ ...values, updatedAt: new Date().toISOString().replace("T", " ").slice(0, 19) })
      .where(eq(systemOptions.id, data.id))
      .run();
    return;
  }

  db.insert(systemOptions)
    .values({ id: crypto.randomUUID(), ...values })
    .run();
}

export function deleteSystemOption(db: Db, id: string) {
  db.delete(systemOptions).where(eq(systemOptions.id, id)).run();
}
