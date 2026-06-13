import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireAuth } from "@/lib/db/middleware";
import { assertSupportOrManagerRole } from "@/lib/auth/rbac.server";
import { getPrimaryRole } from "@/lib/phase2/shared";
import * as profilesRepo from "@/lib/db/repositories/profiles";
import * as engineersRepo from "@/lib/db/repositories/engineers";
import * as catalogRepo from "@/lib/db/repositories/catalog";
import * as settingsRepo from "@/lib/db/repositories/settings";

const engineerSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(25).optional().nullable(),
  whatsapp: z.string().trim().max(25).optional().nullable(),
  email: z.string().email().optional().nullable(),
  governorate: z.string().trim().max(80).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
  specialization: z.string().trim().max(120).optional().nullable(),
  type: z.enum(["internal", "external", "freelancer"]),
  availability_status: z.enum(["available", "busy", "inactive"]),
  notes: z.string().trim().max(1500).optional().nullable(),
});

const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name_ar: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/),
});

const brandSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  category_id: z.string().uuid(),
});

const productSchema = z.object({
  id: z.string().uuid().optional(),
  category_id: z.string().uuid(),
  brand_id: z.string().uuid(),
  model: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional().nullable(),
  is_active: z.boolean(),
});

const errorCodeSchema = z.object({
  id: z.string().uuid().optional(),
  product_id: z.string().uuid().optional().nullable(),
  code: z.string().trim().min(1).max(60),
  category: z.enum(["software", "technical"]),
  description: z.string().trim().max(2000).optional().nullable(),
  common_causes: z.string().trim().max(4000).optional().nullable(),
  recommended_solution: z.string().trim().max(4000).optional().nullable(),
  occurrences_count: z.number().int().min(0).max(999999).default(0),
});

const linkEngineerSchema = z.object({
  engineerId: z.string().uuid(),
  profileId: z.string().uuid(),
});

const systemOptionSchema = z.object({
  id: z.string().uuid().optional(),
  group: z.string().trim().min(2).max(60),
  label: z.string().trim().min(2).max(120),
  value: z.string().trim().min(1).max(120),
  parent_value: z.string().trim().max(120).optional().nullable(),
  sort_order: z.number().int().default(0),
  is_active: z.boolean().default(true),
});

const deleteIdSchema = z.object({
  id: z.string().uuid(),
});

export const getAccessContext = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    const { db, userId, roles } = context;
    const profile = profilesRepo.ensureProfile(db, userId);

    return {
      userId,
      profile,
      roles,
      primaryRole: getPrimaryRole(roles),
    };
  });

export const getDashboardOverview = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    const { db, roles } = context;

    const engineers = engineersRepo.listEngineerAvailability(db);
    const { categories, brandRows, productRows, codeRows } = catalogRepo.countCatalogSummary(db);

    const byAvailability = {
      available: engineers.filter((item) => item.availabilityStatus === "available").length,
      busy: engineers.filter((item) => item.availabilityStatus === "busy").length,
      inactive: engineers.filter((item) => item.availabilityStatus === "inactive").length,
    };

    const topCodes = [...codeRows]
      .sort((a, b) => b.occurrencesCount - a.occurrencesCount)
      .slice(0, 6)
      .map((item) => ({ code: item.code, count: item.occurrencesCount }));

    return {
      roles,
      summary: {
        engineers: engineers.length,
        categories: categories.length,
        brands: brandRows.length,
        products: productRows.length,
        activeProducts: productRows.filter((item) => item.isActive).length,
        errorCodes: codeRows.length,
      },
      engineersByAvailability: byAvailability,
      topErrorCodes: topCodes,
      errorCodeByCategory: {
        software: codeRows.filter((item) => item.category === "software").length,
        technical: codeRows.filter((item) => item.category === "technical").length,
      },
    };
  });

export const listEngineers = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => engineersRepo.listEngineers(context.db));

export const saveEngineer = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => engineerSchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    return engineersRepo.saveEngineer(context.db, data);
  });

export const listProfilesForLink = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    assertSupportOrManagerRole(context.roles);
    return profilesRepo.listProfilesForLink(context.db);
  });

export const linkEngineerToProfile = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => linkEngineerSchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    profilesRepo.linkEngineerToProfile(context.db, data.profileId, data.engineerId);
    return { ok: true };
  });

export const getCatalogData = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => catalogRepo.getCatalogData(context.db));

export const saveCategory = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => categorySchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    catalogRepo.saveCategory(context.db, data);
    return { ok: true };
  });

export const saveBrand = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => brandSchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    catalogRepo.saveBrand(context.db, data);
    return { ok: true };
  });

export const saveProduct = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => productSchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    catalogRepo.saveProduct(context.db, data);
    return { ok: true };
  });

export const listErrorCodes = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => catalogRepo.listErrorCodes(context.db));

export const saveErrorCode = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => errorCodeSchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    catalogRepo.saveErrorCode(context.db, data);
    return { ok: true };
  });

export const deleteCategory = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => deleteIdSchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    catalogRepo.deleteCategory(context.db, data.id);
    return { ok: true };
  });

export const deleteBrand = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => deleteIdSchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    catalogRepo.deleteBrand(context.db, data.id);
    return { ok: true };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => deleteIdSchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    catalogRepo.deleteProduct(context.db, data.id);
    return { ok: true };
  });

export const listSystemOptions = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => settingsRepo.getSystemOptions(context.db));

export const saveSystemOption = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => systemOptionSchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    settingsRepo.saveSystemOption(context.db, data);
    return { ok: true };
  });

export const deleteSystemOption = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((input) => deleteIdSchema.parse(input))
  .handler(async ({ context, data }) => {
    assertSupportOrManagerRole(context.roles);
    settingsRepo.deleteSystemOption(context.db, data.id);
    return { ok: true };
  });
