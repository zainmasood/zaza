import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { createDbClient } from "@/lib/db/postgrest-compat";
import { hashPassword } from "@/lib/auth/password";
import { users, userRoles } from "@/lib/db/schema";

const DEMO_TAG = "[DEMO-ENERGIE]";
const DEMO_EMAIL = "demo@welcome-hub.local";
const DEMO_PASSWORD = "demo1234";

type SeedSummary = {
  categories: number;
  brands: number;
  products: number;
  errorCodes: number;
  engineers: number;
  customers: number;
  systems: number;
  assets: number;
  knowledgeArticles: number;
  tickets: number;
  assignments: number;
  notifications: number;
};

const zeroSummary = (): SeedSummary => ({
  categories: 0,
  brands: 0,
  products: 0,
  errorCodes: 0,
  engineers: 0,
  customers: 0,
  systems: 0,
  assets: 0,
  knowledgeArticles: 0,
  tickets: 0,
  assignments: 0,
  notifications: 0,
});

const TABLE_NAMES = [
  "engineers",
  "product_categories",
  "brands",
  "products",
  "error_codes",
  "customers",
  "customer_systems",
  "system_assets",
  "knowledge_base",
  "tickets",
  "assignments",
  "notifications",
] as const;

export async function getDbStatus() {
  const db = getDb();
  const client = createDbClient(db);
  const counters = await Promise.all(
    TABLE_NAMES.map(async (name) => {
      const res = (await client.from(name).select("id", { count: "exact", head: true })) as {
        count?: number;
      };
      return [name, res.count ?? 0] as const;
    }),
  );
  return Object.fromEntries(counters);
}

async function ensureDemoUser(db: ReturnType<typeof getDb>) {
  const row = db.select().from(users).where(eq(users.email, DEMO_EMAIL)).get();
  if (row) return row.id;

  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  db.insert(users).values({ id: userId, email: DEMO_EMAIL, passwordHash }).run();
  db.insert(userRoles).values({ id: crypto.randomUUID(), userId, role: "support_engineer" }).run();
  return userId;
}

export async function seedDemoData(currentUserId?: string) {
  const db = getDb();
  const supabase = createDbClient(db);
  const summary = zeroSummary();
  const seedUserId = currentUserId ?? (await ensureDemoUser(db));

  const categoriesPayload = [
    { name_ar: "انفرترات", slug: "inverters" },
    { name_ar: "بطاريات", slug: "batteries" },
    { name_ar: "ألواح شمسية", slug: "solar-panels" },
  ];

  for (const cat of categoriesPayload) {
    const { data: existing } = await supabase
      .from("product_categories")
      .select("id, slug")
      .eq("slug", cat.slug)
      .maybeSingle();
    if (!existing) {
      await supabase.from("product_categories").insert(cat);
      summary.categories += 1;
    }
  }

  const { data: categoryRows } = await supabase.from("product_categories").select("id, slug");
  const categoriesBySlug = Object.fromEntries(
    (categoryRows ?? []).map((item: any) => [item.slug, item.id]),
  );

  const brandsPayload = [
    { name: "Sungrow", category_id: categoriesBySlug.inverters },
    { name: "Huawei", category_id: categoriesBySlug.inverters },
    { name: "Pylontech", category_id: categoriesBySlug.batteries },
    { name: "Jinko", category_id: categoriesBySlug["solar-panels"] },
  ].filter((item) => Boolean(item.category_id));

  for (const brand of brandsPayload) {
    const { data: existing } = await supabase
      .from("brands")
      .select("id")
      .eq("name", brand.name)
      .eq("category_id", brand.category_id)
      .maybeSingle();
    if (!existing) {
      await supabase.from("brands").insert(brand);
      summary.brands += 1;
    }
  }

  const { data: brandRows } = await supabase.from("brands").select("id, name, category_id");
  const findBrandId = (name: string, categorySlug: string) =>
    (brandRows ?? []).find(
      (item: any) => item.name === name && item.category_id === categoriesBySlug[categorySlug],
    )?.id;

  const productsPayload = [
    {
      category_id: categoriesBySlug.inverters,
      brand_id: findBrandId("Sungrow", "inverters"),
      model: "SG10RT",
      description: `${DEMO_TAG} انفرتر 10KW`,
      is_active: true,
    },
    {
      category_id: categoriesBySlug.inverters,
      brand_id: findBrandId("Huawei", "inverters"),
      model: "SUN2000-8KTL",
      description: `${DEMO_TAG} انفرتر 8KW`,
      is_active: true,
    },
    {
      category_id: categoriesBySlug.batteries,
      brand_id: findBrandId("Pylontech", "batteries"),
      model: "US5000",
      description: `${DEMO_TAG} بطارية`,
      is_active: true,
    },
  ].filter((item) => item.category_id && item.brand_id);

  for (const product of productsPayload) {
    const { data: existing } = await supabase
      .from("products")
      .select("id")
      .eq("brand_id", product.brand_id)
      .eq("model", product.model)
      .maybeSingle();
    if (!existing) {
      await supabase.from("products").insert(product);
      summary.products += 1;
    }
  }

  const { data: productRows } = await supabase.from("products").select("id, model");
  const productByModel = Object.fromEntries(
    (productRows ?? []).map((item: any) => [item.model, item.id]),
  );

  const errorCodesPayload = [
    {
      product_id: productByModel.SG10RT ?? null,
      code: "E031",
      category: "software",
      description: `${DEMO_TAG} انقطاع شبكة`,
      occurrences_count: 14,
    },
    {
      product_id: productByModel["SUN2000-8KTL"] ?? null,
      code: "T112",
      category: "technical",
      description: `${DEMO_TAG} ارتفاع حرارة`,
      occurrences_count: 8,
    },
  ];

  for (const ec of errorCodesPayload) {
    const { data: existing } = await supabase
      .from("error_codes")
      .select("id")
      .eq("code", ec.code)
      .maybeSingle();
    if (!existing) {
      await supabase.from("error_codes").insert(ec);
      summary.errorCodes += 1;
    }
  }

  const systemOptionsPayload = [
    { group: "engineer_types", value: "internal", label: "داخلي", sort_order: 1 },
    { group: "engineer_types", value: "external", label: "خارجي", sort_order: 2 },
    { group: "engineer_types", value: "freelancer", label: "مستقل", sort_order: 3 },
    { group: "governorates", value: "baghdad", label: "بغداد", sort_order: 1 },
    { group: "governorates", value: "basra", label: "البصرة", sort_order: 2 },
    { group: "governorates", value: "erbil", label: "أربيل", sort_order: 3 },
    {
      group: "cities",
      value: "baghdad_karkh",
      label: "الكرخ",
      parent_value: "baghdad",
      sort_order: 1,
    },
    {
      group: "cities",
      value: "baghdad_rusafa",
      label: "الرصافة",
      parent_value: "baghdad",
      sort_order: 2,
    },
    { group: "specializations", value: "solar", label: "طاقة شمسية", sort_order: 1 },
    { group: "specializations", value: "inverters", label: "انفرترات", sort_order: 2 },
  ];

  for (const opt of systemOptionsPayload) {
    const { data: existing } = await supabase
      .from("system_options")
      .select("id")
      .eq("group", opt.group)
      .eq("value", opt.value)
      .maybeSingle();
    if (!existing) {
      await supabase.from("system_options").insert(opt);
    }
  }

  const engineers = [
    {
      name: "م. أحمد فؤاد",
      type: "internal",
      availability_status: "available",
      governorate: "القاهرة",
      city: "مدينة نصر",
    },
    {
      name: "م. سارة محمود",
      type: "internal",
      availability_status: "busy",
      governorate: "الجيزة",
      city: "الدقي",
    },
    {
      name: "م. كريم علي",
      type: "external",
      availability_status: "available",
      governorate: "الإسكندرية",
      city: "سيدي جابر",
    },
  ];

  const engineerIds: string[] = [];
  for (const engineer of engineers) {
    const { data: existing } = await supabase
      .from("engineers")
      .select("id")
      .eq("name", engineer.name)
      .maybeSingle();
    if (existing?.id) {
      engineerIds.push(existing.id);
    } else {
      const { data: created } = await supabase
        .from("engineers")
        .insert(engineer)
        .select("id")
        .single();
      engineerIds.push(created.id);
      summary.engineers += 1;
    }
  }

  const customersPayload = [
    {
      name: "شركة النور للمقاولات",
      phone: "201000000101",
      governorate: "القاهرة",
      city: "التجمع",
      notes: `${DEMO_TAG}`,
      created_by: seedUserId,
    },
    {
      name: "مصنع الأمل للأغذية",
      phone: "201000000202",
      governorate: "الجيزة",
      city: "6 أكتوبر",
      notes: `${DEMO_TAG}`,
      created_by: seedUserId,
    },
  ];

  const customerByPhone: Record<string, string> = {};
  for (const customer of customersPayload) {
    const { data: existing } = await supabase
      .from("customers")
      .select("id, phone")
      .eq("phone", customer.phone)
      .maybeSingle();
    if (existing?.id) {
      customerByPhone[customer.phone] = existing.id;
    } else {
      const { data: created } = await supabase
        .from("customers")
        .insert(customer)
        .select("id, phone")
        .single();
      customerByPhone[created.phone] = created.id;
      summary.customers += 1;
    }
  }

  const systemsPayload = [
    {
      customer_id: customerByPhone["201000000101"],
      system_name: "PV Roof A",
      installation_date: "2025-01-20",
      status: "active",
      notes: DEMO_TAG,
      created_by: seedUserId,
    },
    {
      customer_id: customerByPhone["201000000202"],
      system_name: "Factory Line 1",
      installation_date: "2024-11-07",
      status: "active",
      notes: DEMO_TAG,
      created_by: seedUserId,
    },
  ].filter((s) => s.customer_id);

  const systemIds: string[] = [];
  for (const system of systemsPayload) {
    const { data: existing } = await supabase
      .from("customer_systems")
      .select("id")
      .eq("customer_id", system.customer_id)
      .eq("system_name", system.system_name)
      .maybeSingle();
    if (existing?.id) {
      systemIds.push(existing.id);
    } else {
      const { data: created } = await supabase
        .from("customer_systems")
        .insert(system)
        .select("id")
        .single();
      systemIds.push(created.id);
      summary.systems += 1;
    }
  }

  const assetsPayload = [
    {
      customer_system_id: systemIds[0],
      product_id: productByModel.SG10RT,
      quantity: 2,
      serial_number: `${DEMO_TAG}-INV-001`,
      warranty_status: "valid",
    },
    {
      customer_system_id: systemIds[1],
      product_id: productByModel.US5000,
      quantity: 6,
      serial_number: `${DEMO_TAG}-BAT-001`,
      warranty_status: "valid",
    },
  ].filter((a) => a.customer_system_id && a.product_id);

  for (const asset of assetsPayload) {
    const { data: existing } = await supabase
      .from("system_assets")
      .select("id")
      .eq("serial_number", asset.serial_number)
      .maybeSingle();
    if (!existing) {
      await supabase.from("system_assets").insert(asset);
      summary.assets += 1;
    }
  }

  const { data: existingKb } = await supabase
    .from("knowledge_base")
    .select("id")
    .eq("title", `${DEMO_TAG} إعادة مزامنة اتصال الانفرتر`)
    .maybeSingle();
  let knowledgeBaseId = existingKb?.id ?? null;
  if (!knowledgeBaseId) {
    const { data: kb } = await supabase
      .from("knowledge_base")
      .insert({
        title: `${DEMO_TAG} إعادة مزامنة اتصال الانفرتر`,
        issue_description: "رسالة فقد اتصال الشبكة",
        solution_steps: "فحص الشبكة وإعادة التشغيل",
        product_id: productByModel.SG10RT ?? null,
        error_code_text: "E031",
        source: "manual",
        linked_ticket_ids: [],
        success_count: 12,
        fail_count: 2,
        effectiveness_rate: 85.71,
        created_by: seedUserId,
      })
      .select("id")
      .single();
    knowledgeBaseId = kb.id;
    summary.knowledgeArticles += 1;
  }

  const { data: existingTickets } = await supabase
    .from("tickets")
    .select("id")
    .ilike("description", `%${DEMO_TAG}%`)
    .limit(1);
  const createdTicketIds: string[] = [];
  if ((existingTickets ?? []).length === 0) {
    const tickets = [
      {
        customer_id: customerByPhone["201000000101"],
        customer_system_id: systemIds[0],
        ticket_type: "fault",
        status: "assigned_field",
        priority: "high",
        description: `${DEMO_TAG} توقف انفرتر`,
        affected_product_id: productByModel.SG10RT,
        error_code_text: "E031",
        knowledge_base_id: knowledgeBaseId,
        created_by: seedUserId,
      },
      {
        customer_id: customerByPhone["201000000202"],
        customer_system_id: systemIds[1],
        ticket_type: "preventive_maintenance",
        status: "in_progress",
        priority: "medium",
        description: `${DEMO_TAG} صيانة دورية`,
        affected_product_id: productByModel.US5000,
        error_code_text: "PM-01",
        created_by: seedUserId,
      },
    ].filter((t) => t.customer_id);

    for (const ticket of tickets) {
      const { data: created } = await supabase.from("tickets").insert(ticket).select("id").single();
      createdTicketIds.push(created.id);
      summary.tickets += 1;
    }
  }

  if (createdTicketIds.length > 0 && engineerIds.length > 0) {
    for (let index = 0; index < createdTicketIds.length; index += 1) {
      await supabase.from("assignments").insert({
        ticket_id: createdTicketIds[index],
        customer_system_id: systemIds[index % systemIds.length] ?? null,
        engineer_id: engineerIds[index % engineerIds.length],
        assigned_by: seedUserId,
        assignment_type: "repair_visit",
        status: index === 0 ? "in_progress" : "pending",
      });
      summary.assignments += 1;
    }
  }

  const { data: existingNotif } = await supabase
    .from("notifications")
    .select("id")
    .eq("title", `${DEMO_TAG} تم تجهيز بيئة تجريبية`)
    .maybeSingle();
  if (!existingNotif) {
    await supabase.from("notifications").insert({
      title: `${DEMO_TAG} تم تجهيز بيئة تجريبية`,
      body: "تم إدخال بيانات تجريبية.",
      type: "system",
      created_by: seedUserId,
    });
    summary.notifications += 1;
  }

  return summary;
}
