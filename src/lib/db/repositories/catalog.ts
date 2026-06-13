import { eq, asc, desc } from "drizzle-orm";
import type { getDb } from "@/lib/db/client";
import { productCategories, brands, products, errorCodes } from "@/lib/db/schema";
import { mapCategory, mapBrand, mapProduct, mapErrorCode } from "@/lib/db/mappers";

type Db = ReturnType<typeof getDb>;

export function getCatalogData(db: Db) {
  const categories = db
    .select()
    .from(productCategories)
    .orderBy(asc(productCategories.nameAr))
    .all()
    .map(mapCategory);
  const brandRows = db.select().from(brands).orderBy(asc(brands.name)).all().map(mapBrand);
  const productRows = db
    .select()
    .from(products)
    .orderBy(desc(products.createdAt))
    .all()
    .map(mapProduct);
  return { categories, brands: brandRows, products: productRows };
}

export function saveCategory(db: Db, data: { id?: string; name_ar: string; slug: string }) {
  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  if (data.id) {
    db.update(productCategories)
      .set({ nameAr: data.name_ar, slug: data.slug, updatedAt: now })
      .where(eq(productCategories.id, data.id))
      .run();
    return;
  }
  db.insert(productCategories)
    .values({ id: crypto.randomUUID(), nameAr: data.name_ar, slug: data.slug })
    .run();
}

export function saveBrand(db: Db, data: { id?: string; name: string; category_id: string }) {
  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  if (data.id) {
    db.update(brands)
      .set({ name: data.name, categoryId: data.category_id, updatedAt: now })
      .where(eq(brands.id, data.id))
      .run();
    return;
  }
  db.insert(brands)
    .values({ id: crypto.randomUUID(), name: data.name, categoryId: data.category_id })
    .run();
}

export function saveProduct(
  db: Db,
  data: {
    id?: string;
    category_id: string;
    brand_id: string;
    model: string;
    description?: string | null;
    is_active: boolean;
  },
) {
  const values = {
    categoryId: data.category_id,
    brandId: data.brand_id,
    model: data.model,
    description: data.description ?? null,
    isActive: data.is_active ? 1 : 0,
  };

  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  if (data.id) {
    db.update(products)
      .set({ ...values, updatedAt: now })
      .where(eq(products.id, data.id))
      .run();
    return;
  }
  db.insert(products)
    .values({ id: crypto.randomUUID(), ...values })
    .run();
}

export function listErrorCodes(db: Db) {
  return db.select().from(errorCodes).orderBy(desc(errorCodes.createdAt)).all().map(mapErrorCode);
}

export function saveErrorCode(
  db: Db,
  data: {
    id?: string;
    product_id?: string | null;
    code: string;
    category: string;
    description?: string | null;
    common_causes?: string | null;
    recommended_solution?: string | null;
    occurrences_count: number;
  },
) {
  const values = {
    productId: data.product_id ?? null,
    code: data.code,
    category: data.category,
    description: data.description ?? null,
    commonCauses: data.common_causes ?? null,
    recommendedSolution: data.recommended_solution ?? null,
    occurrencesCount: data.occurrences_count,
  };

  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  if (data.id) {
    db.update(errorCodes)
      .set({ ...values, updatedAt: now })
      .where(eq(errorCodes.id, data.id))
      .run();
    return;
  }
  db.insert(errorCodes)
    .values({ id: crypto.randomUUID(), ...values })
    .run();
}

export function countCatalogSummary(db: Db) {
  const categories = db.select({ id: productCategories.id }).from(productCategories).all();
  const brandRows = db.select({ id: brands.id }).from(brands).all();
  const productRows = db
    .select({ id: products.id, isActive: products.isActive })
    .from(products)
    .all();
  const codeRows = db
    .select({
      id: errorCodes.id,
      code: errorCodes.code,
      occurrencesCount: errorCodes.occurrencesCount,
      category: errorCodes.category,
    })
    .from(errorCodes)
    .all();

  return { categories, brandRows, productRows, codeRows };
}

export function deleteCategory(db: Db, id: string) {
  db.delete(productCategories).where(eq(productCategories.id, id)).run();
}

export function deleteBrand(db: Db, id: string) {
  db.delete(brands).where(eq(brands.id, id)).run();
}

export function deleteProduct(db: Db, id: string) {
  // Soft delete for products
  db.update(products).set({ isActive: 0 }).where(eq(products.id, id)).run();
}
