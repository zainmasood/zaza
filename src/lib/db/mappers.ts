import type {
  engineers,
  profiles,
  productCategories,
  brands,
  products,
  errorCodes,
  systemOptions,
} from "./schema";

type EngineerRow = typeof engineers.$inferSelect;
type ProfileRow = typeof profiles.$inferSelect;
type CategoryRow = typeof productCategories.$inferSelect;
type BrandRow = typeof brands.$inferSelect;
type ProductRow = typeof products.$inferSelect;
type ErrorCodeRow = typeof errorCodes.$inferSelect;
type SystemOptionRow = typeof systemOptions.$inferSelect;

export function mapEngineer(row: EngineerRow) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    whatsapp: row.whatsapp,
    email: row.email,
    governorate: row.governorate,
    city: row.city,
    specialization: row.specialization,
    type: row.type,
    availability_status: row.availabilityStatus,
    notes: row.notes,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export function mapProfile(row: ProfileRow) {
  return {
    id: row.id,
    full_name: row.fullName,
    phone: row.phone,
    email: row.email,
    engineer_id: row.engineerId,
    is_active: Boolean(row.isActive),
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export function mapCategory(row: CategoryRow) {
  return {
    id: row.id,
    name_ar: row.nameAr,
    slug: row.slug,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export function mapBrand(row: BrandRow) {
  return {
    id: row.id,
    name: row.name,
    category_id: row.categoryId,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export function mapProduct(row: ProductRow) {
  return {
    id: row.id,
    category_id: row.categoryId,
    brand_id: row.brandId,
    model: row.model,
    description: row.description,
    is_active: Boolean(row.isActive),
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export function mapErrorCode(row: ErrorCodeRow) {
  return {
    id: row.id,
    code: row.code,
    category: row.category,
    description: row.description,
    common_causes: row.commonCauses,
    recommended_solution: row.recommendedSolution,
    occurrences_count: row.occurrencesCount,
    product_id: row.productId,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export function mapSystemOption(row: SystemOptionRow) {
  return {
    id: row.id,
    group: row.group,
    label: row.label,
    value: row.value,
    parent_value: row.parentValue,
    sort_order: row.sortOrder,
    is_active: Boolean(row.isActive),
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}
