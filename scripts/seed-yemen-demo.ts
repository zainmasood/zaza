import { getDb } from "../src/lib/db/client";
import { hashPassword } from "../src/lib/auth/password";
import {
  users,
  userRoles,
  profiles,
  productCategories,
  brands,
  products,
  errorCodes,
  engineers,
  customers,
  customerSystems,
  systemAssets,
  knowledgeBase,
  tickets,
  assignments,
  notifications,
  knowledgeFeedback,
} from "../src/lib/db/schema";
import { eq } from "drizzle-orm";

type Db = ReturnType<typeof getDb>;

const TAG = "[YE-DEMO]";

const GOVERNORATES = [
  "صنعاء",
  "عدن",
  "تعز",
  "الحديدة",
  "حضرموت",
  "إب",
  "ذمار",
  "مأرب",
  "صعدة",
  "لحج",
  "أبين",
  "شبوة",
  "عمران",
  "الضالع",
  "البيضاء",
  "حجة",
  "المحويت",
  "ريمة",
  "الجوف",
  "سقطرى",
];

const CITIES: Record<string, string[]> = {
  صنعاء: ["السبعين", "التحرير", "الوحدة", "الصافية", "شعوب", "معين", "بني الحارث"],
  عدن: ["خور مكسر", "المعلا", "التواهي", "كريتر", "دار سعد", "الشيخ عثمان", "البريقة"],
  تعز: ["المطار", "صالة", "باب المندب", "جبل حبشي", "المواسط", "ماوية", "الشرائع"],
  الحديدة: ["الحوك", "الميناء", "التحيتا", "باجل", "الزهرة", "المراوعة", "بيت الفقية"],
  حضرموت: ["المكلا", "الشحر", "سيئون", "تريم", "القطن", "غيل باوزير", "دوعن"],
  إب: ["الظهار", "المشنة", "العدين", "النادرة", "السدة", "السياني", "بعدان"],
  ذمار: ["مدينة ذمار", "عتمة", "ميفعة عنس", "الحداء", "ضوران", "جهران", "عنس"],
  مأرب: ["مدينة مأرب", "الوادي", "صرواح", "مجزر", "حريب", "الجوبة", "عبيدة"],
  صعدة: ["مدينة صعدة", "حيدان", "سحار", "رازح", "باقم", "مجز", "منبه"],
  لحج: ["الحوطة", "تبن", "المسيمير", "يافع", "حبيل جبر", "القبيطة", "المفلحي"],
  أبين: ["زنجبار", "خنفر", "مودية", "الوضيع", "جعار", "لودر", "سباح"],
  شبوة: ["عتق", "بيحان", "عرماء", "حبان", "ميفعة", "الروضة", "عسيلان"],
  عمران: ["مدينة عمران", "ريدة", "حرف سفيان", "قفلة عذر", "الخمر", "العشة", "شهارة"],
  الضالع: ["الضالع", "الازارق", "قعطبة", "دمت", "الشعيب", "جبان", "الحشاء"],
  البيضاء: ["البيضاء", "رداع", "الصومعة", "ذي ناعم", "ولد ربيش", "الطفة", "مكيراس"],
  حجة: ["حجة", "حرض", "مستبأ", "شرس", "كحلان", "أسلم", "الجميمة"],
  المحويت: ["المحويت", "الخبت", "الطويلة", "حفاش", "القادسية", "بن سعد", "ملحان"],
  ريمة: ["الجبين", "الجعفرية", "بني الضبيبي", "كسمة", "مغرب عنس", "الصلية", "مزهر"],
  الجوف: ["الحزم", "المطمة", "خلق", "خبب", "المصلوب", "الغيل", "الزاهر"],
  سقطرى: ["حديبو", "قلنسية", "الطرف", "سقام", "دهمس", "معيرف", "نوجد"],
};

const PHONE_PREFIXES = ["96777", "96773", "96771", "96770", "96778"];

function randomPhone(): string {
  const prefix = PHONE_PREFIXES[Math.floor(Math.random() * PHONE_PREFIXES.length)];
  const rest = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join("");
  return prefix + rest;
}

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickCity(gov: string): string {
  const cities = CITIES[gov];
  return cities ? randomItem(cities) : "مركز المحافظة";
}

const ENGINEERS_DATA = [
  { name: "م. عبدالملك الحمزي", spec: "أنظمة شمسية", type: "internal" },
  { name: "م. خالد النجار", spec: "انفرترات", type: "internal" },
  { name: "م. ياسر العراسي", spec: "بطاريات", type: "internal" },
  { name: "م. محمد مرشد بازياد", spec: "صيانة عامة", type: "internal" },
  { name: "م. نبيل الصبري", spec: "ألواح شمسية", type: "internal" },
  { name: "م. علي محمد بازياد", spec: "أنظمة شبكات", type: "internal" },
  { name: "م. أحمد قائد الجرادي", spec: "تركيبات", type: "external" },
  { name: "م. وليد عبدالله سعيد", spec: "صيانة ميدانية", type: "external" },
  { name: "م. صادق أحمد النزيلي", spec: "أنظمة طاقة", type: "external" },
  { name: "م. يحيى حسين الماوري", spec: "كهرباء صناعية", type: "external" },
  { name: "م. جلال عبدالملك النهمي", spec: "تحكم آلي", type: "external" },
  { name: "م. فهمي علي الكميم", spec: "تبريد وتكييف", type: "external" },
];

const CUSTOMERS_DATA = [
  { name: "شركة السعيد للطاقة الشمسية", phone: "967711234567" },
  { name: "مؤسسة بازياد للتجارة", phone: "967722345678" },
  { name: "مجموعة الحمزي للمقاولات", phone: "967733456789" },
  { name: "شركة النجار للإلكترونيات", phone: "967744567890" },
  { name: "مصنع العراسي للصناعات", phone: "967755678901" },
  { name: "شركة اليمن للطاقة المتجددة", phone: "967766789012" },
  { name: "مؤسسة الصبري للمشاريع", phone: "967777890123" },
  { name: "مجموعة بازياد العالمية", phone: "967788901234" },
  { name: "شركة الجرادي للتجارة", phone: "967799012345" },
  { name: "مؤسسة النزيلي للمقاولات", phone: "967700123456" },
  { name: "شركة حضرموت للطاقة", phone: "967711345678" },
  { name: "مصنع تعز للصناعات المعدنية", phone: "967722456789" },
  { name: "مجموعة عدن التجارية", phone: "967733567890" },
  { name: "شركة مأرب للبترول والطاقة", phone: "967744678901" },
  { name: "مؤسسة إب للإنشاءات", phone: "967755789012" },
];

const KNOWLEDGE_ARTICLES = [
  {
    title: "إعادة مزامنة اتصال الانفرتر بعد انقطاع الشبكة",
    issue: "رسالة فقد اتصال الشبكة F01 تظهر على شاشة الانفرتر بعد عودة الكهرباء.",
    solution:
      "1. فصل الانفرتر من القاطع الرئيسي\n2. الانتظار 5 دقائق\n3. إعادة التشغيل\n4. التأكد من ظهور علامة الشبكة\n5. في حال استمرار المشكة مراجعة إعدادات الربط",
    code: "F01",
    ec: "E031",
  },
  {
    title: "انخفاض جهد البطارية BMS",
    issue: "البطارية لا تشحن بالكامل وتظهر رسالة Low Voltage على شاشة BMS.",
    solution:
      "1. فحص توصيلات الكابلات بين الانفرتر والبطارية\n2. قياس الجهد عند أطراف البطارية\n3. ضبط بروفيل الشحن في الانفرتر\n4. في حال استمرار المشكلة قد تحتاج البطارية لمعايرة",
    code: "LV-01",
    ec: "B102",
  },
  {
    title: "ارتفاع حرارة الانفرتر",
    issue: "الانفرتر يتوقف عن العمل بعد ساعة من التشغيل وتظهر رسالة Overheat.",
    solution:
      "1. التأكد من التهوية حول الانفرتر\n2. فحص مروحة التبريد\n3. تنظيف فلاتر الهواء\n4. تقليل الحمل إن أمكن\n5. تركيب مظلة شمسية إذا كان في مكان مكشوف",
    code: "OH-01",
    ec: "T112",
  },
  {
    title: "خطأ أرضي في الألواح الشمسية",
    issue: "يظهر خطأ GFI أو Earth Fault في نظام الانفرتر.",
    solution:
      "1. فصل جميع الألواح عن الانفرتر\n2. قياس مقاومة العزل بين الألواح والأرض\n3. تحديد اللوح المتضرر\n4. استبدال اللوح أو عزل الخلل\n5. إعادة الاختبار",
    code: "GF-01",
    ec: "E021",
  },
  {
    title: "ضعف الأداء في الألواح الشمسية",
    issue: "إنتاجية الألواح أقل من المتوقع بنسبة 30% أو أكثر.",
    solution:
      "1. فحص نظافة الألواح\n2. التأكد من عدم وجود تظليل\n3. قياس جهد كل لوح على حدة\n4. فحص توصيلات الموصلات (MC4)\n5. مراجعة زاوية الميل",
    code: "PERF-01",
    ec: "P101",
  },
  {
    title: "عدم شحن البطارية من الشبكة",
    issue: "البطارية لا تشحن عند توفر الشبكة وتفضل الشحن من الطاقة الشمسية فقط.",
    solution:
      "1. فحص إعدادات أولوية الشحن في الانفرتر\n2. التأكد من بروفيل الشحن الصحيح\n3. ضبط توقيت الشحن من الشبكة\n4. فحص حساس التيار",
    code: "CHG-01",
    ec: "B201",
  },
  {
    title: "توقف نظام الضخ الشمسي",
    issue: "المضخة لا تعمل رغم توفر الطاقة من الألواح.",
    solution:
      "1. فحص انفرتر الضخ\n2. قياس جهد الدخل من الألواح\n3. التأكد من عدم وجود هواء في المضخة\n4. فحص حساس مستوى الماء\n5. اختبار تشغيل يدوي",
    code: "PUMP-01",
    ec: "S301",
  },
  {
    title: "خطأ في الاتصال بين الانفرتر والمراقبة",
    issue: "تطبيق المراقبة لا يعرض بيانات الانفرتر.",
    solution:
      "1. التأكد من اتصال الواي فاي أو الكابل\n2. فحص إعدادات الشبكة في الانفرتر\n3. إعادة تشغيل جهاز التوجيه (Router)\n4. تحديث البرنامج الثابت للانفرتر\n5. الاتصال بالدعم الفني",
    code: "COM-01",
    ec: "C401",
  },
];

async function ensureSeedUser(db: Db) {
  const existing = db
    .select()
    .from(users)
    .where(eq(users.email, "yemen-demo@welcome-hub.local"))
    .get();
  if (existing) return existing.id;

  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword("demo1234");
  db.insert(users)
    .values({ id: userId, email: "yemen-demo@welcome-hub.local", passwordHash })
    .run();
  db.insert(userRoles).values({ id: crypto.randomUUID(), userId, role: "support_engineer" }).run();
  db.insert(userRoles).values({ id: crypto.randomUUID(), userId, role: "manager" }).run();
  db.insert(profiles)
    .values({
      id: userId,
      fullName: "مدير النظام التجريبي",
      phone: "967700000001",
      email: "yemen-demo@welcome-hub.local",
    })
    .run();
  console.log(
    `  [*] Created seed user: yemen-demo@welcome-hub.local / demo1234 (support_engineer + manager)`,
  );
  return userId;
}

async function seedCatalog(db: Db) {
  const catsData = [
    { name_ar: "انفرترات", slug: "inverters" },
    { name_ar: "بطاريات", slug: "batteries" },
    { name_ar: "ألواح شمسية", slug: "solar-panels" },
    { name_ar: "مضخات شمسية", slug: "solar-pumps" },
    { name_ar: "كابلات ووصلات", slug: "cables" },
    { name_ar: "محسنات طاقة", slug: "optimizers" },
  ];

  const catIds: Record<string, string> = {};
  for (const c of catsData) {
    let row = db.select().from(productCategories).where(eq(productCategories.slug, c.slug)).get();
    if (!row) {
      const id = crypto.randomUUID();
      db.insert(productCategories).values({ id, nameAr: c.name_ar, slug: c.slug }).run();
      row = { id, nameAr: c.name_ar, slug: c.slug, createdAt: "", updatedAt: "" };
      console.log(`  [+] Category: ${c.name_ar}`);
    }
    catIds[c.slug] = row.id;
  }

  const brandsData = [
    { name: "Sungrow", slug: "inverters" },
    { name: "Huawei", slug: "inverters" },
    { name: "Growatt", slug: "inverters" },
    { name: "Deye", slug: "inverters" },
    { name: "Pylontech", slug: "batteries" },
    { name: "BYD", slug: "batteries" },
    { name: "Hoppecke", slug: "batteries" },
    { name: "Jinko", slug: "solar-panels" },
    { name: "Longi", slug: "solar-panels" },
    { name: "Trina Solar", slug: "solar-panels" },
    { name: "Canadian Solar", slug: "solar-panels" },
    { name: "JA Solar", slug: "solar-panels" },
    { name: "Grundfos", slug: "solar-pumps" },
    { name: "Lorentz", slug: "solar-pumps" },
    { name: "ABB", slug: "cables" },
    { name: "Tigo Energy", slug: "optimizers" },
  ];

  const brandIds: Record<string, string> = {};
  for (const b of brandsData) {
    const catId = catIds[b.slug];
    if (!catId) continue;
    let row = db.select().from(brands).where(eq(brands.name, b.name)).get();
    if (!row) {
      const id = crypto.randomUUID();
      db.insert(brands).values({ id, name: b.name, categoryId: catId }).run();
      row = { id, name: b.name, categoryId: catId, createdAt: "", updatedAt: "" };
      console.log(`  [+] Brand: ${b.name}`);
    }
    brandIds[b.name] = row.id;
  }

  const productsData = [
    { brand: "Sungrow", model: "SG10RT", desc: "انفرتر 10KW ثلاثي الطور", cat: "inverters" },
    { brand: "Sungrow", model: "SG5KTL", desc: "انفرتر 5KW أحادي الطور", cat: "inverters" },
    { brand: "Huawei", model: "SUN2000-8KTL", desc: "انفرتر 8KW", cat: "inverters" },
    { brand: "Huawei", model: "SUN2000-12KTL", desc: "انفرتر 12KW", cat: "inverters" },
    { brand: "Growatt", model: "MIN 6000TL-X", desc: "انفرتر 6KW", cat: "inverters" },
    { brand: "Growatt", model: "MAX 100KTL", desc: "انفرتر 100KW", cat: "inverters" },
    { brand: "Deye", model: "SUN-8K-SG01LP1", desc: "انفرتر هجين 8KW", cat: "inverters" },
    { brand: "Deye", model: "SUN-12K-SG03LP1", desc: "انفرتر هجين 12KW", cat: "inverters" },
    { brand: "Pylontech", model: "US5000", desc: "بطارية ليثيوم 4.8KWH", cat: "batteries" },
    { brand: "Pylontech", model: "US3000C", desc: "بطارية ليثيوم 3.5KWH", cat: "batteries" },
    { brand: "BYD", model: "LV Battery-Box 10", desc: "بطارية ليثيوم 10KWH", cat: "batteries" },
    { brand: "BYD", model: "LV Battery-Box 5", desc: "بطارية ليثيوم 5KWH", cat: "batteries" },
    { brand: "Hoppecke", model: "FNC 150/2", desc: "بطارية نيكل", cat: "batteries" },
    { brand: "Jinko", model: "JKM540M-72HL4", desc: "لوح 540 واط أحادي", cat: "solar-panels" },
    { brand: "Jinko", model: "JKM450M-72HL4", desc: "لوح 450 واط أحادي", cat: "solar-panels" },
    { brand: "Longi", model: "LR5-54HTH-450M", desc: "لوح 450 واط", cat: "solar-panels" },
    { brand: "Longi", model: "LR5-72HTH-550M", desc: "لوح 550 واط", cat: "solar-panels" },
    { brand: "Trina Solar", model: "TSM-545DE21", desc: "لوح 545 واط", cat: "solar-panels" },
    { brand: "Canadian Solar", model: "CS7N-550", desc: "لوح 550 واط", cat: "solar-panels" },
    { brand: "JA Solar", model: "JAM72D30-540", desc: "لوح 540 واط", cat: "solar-panels" },
    { brand: "Grundfos", model: "SQFlex 2.5-2", desc: "مضخة شمسية 2.5HP", cat: "solar-pumps" },
    { brand: "Lorentz", model: "PS2000", desc: "مضخة شمسية 2HP", cat: "solar-pumps" },
    { brand: "ABB", model: "PV-CABLE-6MM", desc: "كابل شمسي 6 مم", cat: "cables" },
    { brand: "Tigo Energy", model: "TS4-A-O", desc: "محسن طاقة", cat: "optimizers" },
  ];

  const productIds: Record<string, string> = {};
  for (const p of productsData) {
    const brandId = brandIds[p.brand];
    const catId = catIds[p.cat];
    if (!brandId || !catId) continue;
    let row = db.select().from(products).where(eq(products.model, p.model)).get();
    if (!row) {
      const id = crypto.randomUUID();
      db.insert(products)
        .values({
          id,
          categoryId: catId,
          brandId,
          model: p.model,
          description: `${TAG} ${p.desc}`,
          isActive: 1,
        })
        .run();
      row = {
        id,
        categoryId: catId,
        brandId,
        model: p.model,
        description: `${TAG} ${p.desc}`,
        isActive: 1,
        normalizedModel: null,
        createdAt: "",
        updatedAt: "",
      };
      console.log(`  [+] Product: ${p.model}`);
    }
    productIds[p.model] = row.id;
  }

  const errorCodesData = [
    {
      product: "SG10RT",
      code: "E031",
      cat: "software",
      desc: "انقطاع الشبكة الكهربائية",
      causes: "انقطاع من شركة الكهرباء، تردد غير مستقر",
      solution: "الانتظار حتى عودة الشبكة، فحص إعدادات الربط",
      count: 47,
    },
    {
      product: "SG10RT",
      code: "E021",
      cat: "technical",
      desc: "خطأ أرضي GFI",
      causes: "تلامس كابل مع الأرض، رطوبة في التوصيلات",
      solution: "فحص مقاومة العزل، تحديد موقع الخلل",
      count: 23,
    },
    {
      product: "SUN2000-8KTL",
      code: "T112",
      cat: "technical",
      desc: "ارتفاع حرارة الانفرتر",
      causes: "تهوية غير كافية، درجة حرارة محيطة عالية",
      solution: "تحسين التهوية، تركيب مظلة",
      count: 31,
    },
    {
      product: "SUN2000-8KTL",
      code: "T101",
      cat: "software",
      desc: "خطأ في قراءة الحساسات",
      causes: "حساس تالف، توصيلات مفكوكة",
      solution: "فحص الحساسات وإعادة ربطها",
      count: 15,
    },
    {
      product: "SUN2000-12KTL",
      code: "T205",
      cat: "technical",
      desc: "جهد اللوح مرتفع",
      causes: "عدد ألواح كبير، إشعاع شمسي عالي",
      solution: "مراجعة تصميم المنظومة",
      count: 12,
    },
    {
      product: "US5000",
      code: "B102",
      cat: "software",
      desc: "انخفاض جهد البطارية",
      causes: "تفريغ عميق، عدم شحن لفترة طويلة",
      solution: "شحن البطارية بتيار منخفض، معايرة BMS",
      count: 38,
    },
    {
      product: "US5000",
      code: "B201",
      cat: "software",
      desc: "فشل الاتصال مع BMS",
      causes: "كابل CAN تالف، إصدار برامج غير متوافق",
      solution: "فحص الكابل، تحديث برنامج BMS",
      count: 19,
    },
    {
      product: "US3000C",
      code: "B305",
      cat: "technical",
      desc: "ارتفاع حرارة البطارية",
      causes: "تهوية غير كافية، تيار شحن عالي",
      solution: "تحسين التهوية، تقليل تيار الشحن",
      count: 9,
    },
    {
      product: "JKM540M-72HL4",
      code: "P101",
      cat: "technical",
      desc: "ضعف إنتاجية اللوح",
      causes: "اتساخ الألواح، تظليل جزئي، تلف الخلايا",
      solution: "تنظيف الألواح، إزالة مصادر التظليل",
      count: 42,
    },
    {
      product: "JKM450M-72HL4",
      code: "P205",
      cat: "technical",
      desc: "كسر زجاج اللوح",
      causes: "برَد، حجارة، سوء تركيب",
      solution: "استبدال اللوح المتضرر",
      count: 17,
    },
    {
      product: "SQFlex 2.5-2",
      code: "S301",
      cat: "technical",
      desc: "توقف المضخة",
      causes: "انخفاض منسوب الماء، هواء في المضخة",
      solution: "فحص مستوى الماء، تفريغ الهواء",
      count: 25,
    },
    {
      product: "PS2000",
      code: "S401",
      cat: "software",
      desc: "خطأ في برنامج التحكم",
      causes: "خلل في البرنامج الثابت",
      solution: "تحديث البرنامج الثابت",
      count: 11,
    },
    {
      product: "SG5KTL",
      code: "C401",
      cat: "software",
      desc: "فشل الاتصال بمنصة المراقبة",
      causes: "إعدادات شبكة خاطئة، جهاز توجيه معطل",
      solution: "فحص إعدادات الشبكة، إعادة تشغيل الراوتر",
      count: 28,
    },
    {
      product: "MIN 6000TL-X",
      code: "G501",
      cat: "software",
      desc: "خطأ في تحديث البرنامج",
      causes: "انقطاع التيار أثناء التحديث",
      solution: "إعادة تحديث البرنامج الثابت",
      count: 7,
    },
    {
      product: "SUN-8K-SG01LP1",
      code: "H601",
      cat: "technical",
      desc: "خطأ في التتابع",
      causes: "تيار تسرب، ماس كهربائي",
      solution: "فحص التوصيلات، استبدال التتابع",
      count: 14,
    },
  ];

  for (const e of errorCodesData) {
    const prodId = productIds[e.product];
    if (!prodId) continue;
    const row = db.select().from(errorCodes).where(eq(errorCodes.code, e.code)).get();
    if (!row) {
      const id = crypto.randomUUID();
      db.insert(errorCodes)
        .values({
          id,
          productId: prodId,
          code: e.code,
          category: e.cat,
          description: `${TAG} ${e.desc}`,
          commonCauses: e.causes,
          recommendedSolution: e.solution,
          occurrencesCount: e.count,
        })
        .run();
      console.log(`  [+] Error code: ${e.code} (${e.desc})`);
    }
  }

  return { catIds, brandIds, productIds };
}

async function seedEngineers(db: Db) {
  const engIds: string[] = [];
  for (const eng of ENGINEERS_DATA) {
    let row = db.select().from(engineers).where(eq(engineers.name, eng.name)).get();
    if (!row) {
      const gov = randomItem(GOVERNORATES);
      const phone = randomPhone();
      const id = crypto.randomUUID();
      db.insert(engineers)
        .values({
          id,
          name: eng.name,
          phone,
          whatsapp: phone,
          email: `${eng.name.replace(/[^\w]/g, "").toLowerCase()}@welcome-hub.local`,
          governorate: gov,
          city: pickCity(gov),
          specialization: eng.spec,
          type: eng.type,
          availabilityStatus: randomItem([
            "available",
            "available",
            "available",
            "busy",
            "inactive",
          ]),
          notes: `${TAG} مهندس ${eng.type === "internal" ? "داخلي" : "خارجي"}`,
        })
        .run();
      row = { id };
      console.log(`  [+] Engineer: ${eng.name}`);
    }
    engIds.push(row.id);
  }
  return engIds;
}

async function seedCustomers(db: Db, seedUserId: string) {
  const custIds: string[] = [];
  for (const c of CUSTOMERS_DATA) {
    let row = db.select().from(customers).where(eq(customers.phone, c.phone)).get();
    if (!row) {
      const gov = randomItem(GOVERNORATES);
      const id = crypto.randomUUID();
      db.insert(customers)
        .values({
          id,
          name: c.name,
          phone: c.phone,
          governorate: gov,
          city: pickCity(gov),
          address: `شارع ${randomItem(["الثلاثين", "الستين", "الجمهورية", "الزبيري", "حدة", "المطار"])}, مدينة ${pickCity(gov)}`,
          notes: `${TAG} عميل يمني`,
          createdBy: seedUserId,
        })
        .run();
      row = { id };
      console.log(`  [+] Customer: ${c.name}`);
    }
    custIds.push(row.id);
  }
  return custIds;
}

async function seedSystemsAssets(db: Db, custIds: string[], productIds: Record<string, string>) {
  const sysIds: string[] = [];
  const systemNames = [
    "PV System A",
    "PV System B",
    "Main Factory",
    "Warehouse",
    "Office Building",
    "Farm Pumping",
    "Villa Rooftop",
    "School System",
    "Hospital Backup",
    "Workshop",
  ];

  for (let i = 0; i < custIds.length; i++) {
    const cid = custIds[i];
    const nameIdx = Math.floor(i / 1); // unique name per customer
    const name = systemNames[i % systemNames.length];

    // Check by customer_id + system_name (unique constraint)
    const existing = db
      .select()
      .from(customerSystems)
      .where(eq(customerSystems.customerId, cid))
      .all()
      .find((s) => s.systemName === name);

    if (existing) {
      sysIds.push(existing.id);
      continue;
    }

    const id = crypto.randomUUID();
    const installDate = `202${Math.floor(Math.random() * 5) + 1}-${String(Math.floor(Math.random() * 12) + 1).padStart(2, "0")}-${String(Math.floor(Math.random() * 28) + 1).padStart(2, "0")}`;
    db.insert(customerSystems)
      .values({
        id,
        customerId: cid,
        systemName: name,
        installationDate: installDate,
        status: randomItem(["active", "active", "active", "maintenance"]),
        notes: TAG,
      })
      .run();
    sysIds.push(id);
    console.log(`  [+] System: ${name}`);

    const allProducts = Object.entries(productIds);
    const numAssets = Math.floor(Math.random() * 3) + 1;
    for (let a = 0; a < numAssets; a++) {
      const [model, prodId] = randomItem(allProducts);
      if (!prodId) continue;
      const serial = `YE-${model}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      db.insert(systemAssets)
        .values({
          id: crypto.randomUUID(),
          customerSystemId: id,
          productId: prodId,
          quantity: Math.floor(Math.random() * 10) + 1,
          serialNumber: serial,
          warrantyStatus: randomItem(["valid", "valid", "valid", "expired"]),
          notes: `${TAG} ${model}`,
        })
        .run();
    }
  }
  return sysIds;
}

async function seedKnowledgeBase(db: Db, productIds: Record<string, string>, seedUserId: string) {
  const kbIds: string[] = [];
  for (const article of KNOWLEDGE_ARTICLES) {
    const row = db
      .select()
      .from(knowledgeBase)
      .where(eq(knowledgeBase.title, `${TAG} ${article.title}`))
      .get();
    if (!row) {
      const productModel = Object.keys(productIds).find(
        (m) => errorCodesData.find((ec) => ec.code === article.ec)?.product === m,
      );
      const prodId = productModel ? productIds[productModel] : null;
      const id = crypto.randomUUID();
      db.insert(knowledgeBase)
        .values({
          id,
          title: `${TAG} ${article.title}`,
          issueDescription: article.issue,
          solutionSteps: article.solution,
          productId: prodId,
          errorCodeText: article.ec,
          searchKeywords: `${article.title} ${article.code} ${article.ec}`,
          source: "manual",
          linkedTicketIds: "[]",
          successCount: Math.floor(Math.random() * 30) + 5,
          failCount: Math.floor(Math.random() * 10),
          effectivenessRate: 85 + Math.random() * 15,
          createdBy: seedUserId,
          lifecycleState: "verified",
          verificationState: "verified",
          reviewState: "approved",
          usageCountTotal: Math.floor(Math.random() * 100) + 10,
        })
        .run();
      kbIds.push(id);
      console.log(`  [+] Knowledge: ${article.title}`);
    } else {
      kbIds.push(row.id);
    }
  }
  return kbIds;
}

const errorCodesData = [
  { product: "SG10RT", code: "E031" },
  { product: "SG10RT", code: "E021" },
  { product: "SUN2000-8KTL", code: "T112" },
  { product: "SUN2000-8KTL", code: "T101" },
  { product: "SUN2000-12KTL", code: "T205" },
  { product: "US5000", code: "B102" },
  { product: "US5000", code: "B201" },
  { product: "US3000C", code: "B305" },
  { product: "JKM540M-72HL4", code: "P101" },
  { product: "JKM450M-72HL4", code: "P205" },
  { product: "SQFlex 2.5-2", code: "S301" },
  { product: "PS2000", code: "S401" },
  { product: "SG5KTL", code: "C401" },
  { product: "MIN 6000TL-X", code: "G501" },
  { product: "SUN-8K-SG01LP1", code: "H601" },
];

async function seedTicketsAssignments(
  db: Db,
  custIds: string[],
  sysIds: string[],
  engIds: string[],
  productIds: Record<string, string>,
  kbIds: string[],
  seedUserId: string,
) {
  const statuses = [
    "open",
    "in_progress",
    "resolved_remote",
    "assigned_field",
    "resolved_field",
    "closed",
  ];
  const priorities = ["low", "medium", "medium", "high", "high"];

  const ticketStatus = (i: number) => {
    if (i < 4) return "open";
    if (i < 8) return "in_progress";
    if (i < 11) return "resolved_remote";
    if (i < 14) return "assigned_field";
    if (i < 17) return "resolved_field";
    return "closed";
  };

  const ticketsData = [
    { desc: "انفرتر لا يعمل منذ الصباح", type: "fault" },
    { desc: "الألواح لا تنتج الطاقة المطلوبة", type: "fault" },
    { desc: "بطارية تفرغ بسرعة", type: "fault" },
    { desc: "صيانة دورية للنظام", type: "preventive_maintenance" },
    { desc: "تركيب نظام شمسي جديد", type: "fault" },
    { desc: "المضخة لا تضخ الماء", type: "fault" },
    { desc: "الانفرتر يصدر صوت غريب", type: "fault" },
    { desc: "فحص شامل للمنظومة", type: "preventive_maintenance" },
    { desc: "خطأ E031 يظهر على الشاشة", type: "fault" },
    { desc: "توصيل بطارية إضافية", type: "fault" },
    { desc: "انقطاع التيار الكهربائي أثر على النظام", type: "fault" },
    { desc: "تحديث برنامج الانفرتر", type: "preventive_maintenance" },
    { desc: "تسريب ماء من المضخة", type: "fault" },
    { desc: "نظام الري الشمسي لا يعمل", type: "fault" },
    { desc: "انخفاض جهد البطارية", type: "fault" },
    { desc: "فحص وإصلاح كابلات الألواح", type: "fault" },
    { desc: "تركيب محسنات طاقة", type: "fault" },
    { desc: "ارتفاع حرارة الانفرتر", type: "fault" },
    { desc: "صيانة دورية شاملة", type: "preventive_maintenance" },
    { desc: "إعادة تشغيل النظام بعد عطل", type: "fault" },
  ];

  const ticketIds: string[] = [];
  for (let i = 0; i < ticketsData.length; i++) {
    const t = ticketsData[i];
    const cid = randomItem(custIds);
    const sid = sysIds.length > 0 ? randomItem(sysIds) : null;
    const productModels = Object.keys(productIds);
    const pm = randomItem(productModels);
    const pid = productIds[pm];
    const ecItem = randomItem(errorCodesData);
    const kbId = kbIds.length > 0 ? randomItem(kbIds) : null;
    const status = ticketStatus(i);
    const priority = randomItem(priorities);

    const row = db
      .select()
      .from(tickets)
      .where(eq(tickets.description, `${TAG} ${t.desc} ${i + 1}`))
      .get();
    if (!row) {
      const id = crypto.randomUUID();
      const daysAgo = Math.floor(Math.random() * 30);
      const created = new Date(Date.now() - daysAgo * 86400000).toISOString();
      db.insert(tickets)
        .values({
          id,
          customerId: cid,
          customerSystemId: sid,
          ticketType: t.type,
          status,
          priority,
          description: `${TAG} ${t.desc} ${i + 1}`,
          affectedProductId: pid,
          errorCodeText: ecItem.code,
          knowledgeBaseId: kbId,
          createdBy: seedUserId,
          createdAt: created,
          updatedAt: created,
        })
        .run();
      ticketIds.push(id);
    } else {
      ticketIds.push(row.id);
    }
  }
  console.log(`  [+] ${ticketIds.length} tickets seeded`);

  const assignStatuses = ["pending", "pending", "in_progress", "completed", "completed"];
  for (let i = 0; i < ticketIds.length; i++) {
    const tid = ticketIds[i];
    const eid = randomItem(engIds);
    const sid = sysIds.length > 0 ? randomItem(sysIds) : null;
    const assignStatus = randomItem(assignStatuses);
    const assignType = randomItem(["repair_visit", "repair_visit", "installation"]);

    const exists = db.select().from(assignments).where(eq(assignments.ticketId, tid)).get();
    if (!exists) {
      db.insert(assignments)
        .values({
          id: crypto.randomUUID(),
          ticketId: tid,
          customerSystemId: sid,
          engineerId: eid,
          assignedBy: seedUserId,
          assignmentType: assignType,
          status: assignStatus,
          scheduledDate: new Date(Date.now() + Math.floor(Math.random() * 14) * 86400000)
            .toISOString()
            .split("T")[0],
          notes: `${TAG} تكليف تذكرة رقم ${i + 1}`,
        })
        .run();
    }
  }
  console.log(`  [+] Assignments created for ${ticketIds.length} tickets`);
}

async function seedNotifications(db: Db, seedUserId: string) {
  const notifs = [
    { title: "تم تسجيل تذكرة جديدة بحاجة للمعالجة", type: "assignment" },
    { title: "مهمة ميدانية معلقة منذ 3 أيام", type: "assignment" },
    { title: "تقرير أداء المهندسين الأسبوعي جاهز", type: "system" },
    { title: "تحديث جديد لقاعدة المعرفة متاح", type: "system" },
    { title: "ارتفاع ملحوظ في عدد أعطال الانفرترات", type: "system" },
    { title: "تذكرة ذات أولوية عالية بحاجة للتعامل", type: "assignment" },
    { title: "تقرير الصيانة الدورية للشهر الحالي", type: "system" },
    { title: "بطارية بحاجة للاستبدال في مشروع مأرب", type: "assignment" },
  ];

  for (const n of notifs) {
    const row = db
      .select()
      .from(notifications)
      .where(eq(notifications.title, `${TAG} ${n.title}`))
      .get();
    if (!row) {
      db.insert(notifications)
        .values({
          id: crypto.randomUUID(),
          title: `${TAG} ${n.title}`,
          body: `${TAG} إشعار آلي`,
          type: n.type,
          createdBy: seedUserId,
        })
        .run();
    }
  }
  console.log(`  [+] ${notifs.length} notifications seeded`);
}

async function main() {
  console.log("\n========== تهيئة البيانات التجريبية (اليمن) ==========\n");
  const db = getDb();

  console.log("[1/7] Creating seed user...");
  const seedUserId = await ensureSeedUser(db);

  console.log("[2/7] Seeding catalog (categories, brands, products, error codes)...");
  const { productIds } = await seedCatalog(db);

  console.log("[3/7] Seeding engineers...");
  const engIds = await seedEngineers(db);

  console.log("[4/7] Seeding customers...");
  const custIds = await seedCustomers(db, seedUserId);

  console.log("[5/7] Seeding systems & assets...");
  const sysIds = await seedSystemsAssets(db, custIds, productIds);

  console.log("[6/7] Seeding knowledge base...");
  const kbIds = await seedKnowledgeBase(db, productIds, seedUserId);

  console.log("[7/7] Seeding tickets, assignments & notifications...");
  await seedTicketsAssignments(db, custIds, sysIds, engIds, productIds, kbIds, seedUserId);
  await seedNotifications(db, seedUserId);

  console.log("\n========== تم بنجاح ==========");
  console.log("\nبيانات الدخول:");
  console.log("  البريد:   yemen-demo@welcome-hub.local");
  console.log("  كلمة السر: demo1234");
  console.log("  الدور:    support_engineer + manager");
  console.log(
    "\nملاحظة: المستخدم admin@example.com الموجود مسبقاً لا يزال متاحاً بدور manager فقط.\n",
  );
}

main().catch(console.error);
