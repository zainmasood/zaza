# Energie Connect — نظام إدارة الصيانة والخدمة الميدانية

منصة تشغيلية لإدارة فرق الصيانة الميدانية في شركات الطاقة الشمسية (مهندسون، منتجات، أعطال، عملاء، تذاكر، تكليفات، تقارير).

## المتطلبات

- **Node.js 22+** (مطلوب لـ `better-sqlite3`)
- نشر على خادم Node (VPS، Docker، Railway) — لا يعمل على Edge/Workers

## التشغيل المحلي

```bash
npm install
cp .env.example .env
# عدّل JWT_SECRET في .env

npm run db:init
npm run dev
```

التطبيق يعمل على `http://localhost:8080`

## متغيرات البيئة

```env
SQLITE_DB_PATH=./data/welcome-hub.db
JWT_SECRET=replace-with-a-strong-secret
ATTACHMENTS_DIR=./data/attachments
NODE_ENV=development
ENABLE_DEMO_SEED=false
```

> ملاحظة: يجب عدم استخدام قيمة JWT_SECRET الافتراضية في أي بيئة مشتركة أو إنتاجية. هذه القيمة إلزامية ولن يعمل التطبيق بدونها.
> لتفعيل زر إدخال البيانات التجريبية محليًا فقط، اضبط `ENABLE_DEMO_SEED=true` مؤقتًا.

للنقل لمرة واحدة من Supabase (اختياري):

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

## قاعدة البيانات

- مخطط SQLite: `sqlite/schema.sql`
- Drizzle schema: `src/lib/db/schema.ts`
- تهيئة: `npm run db:init`
- أدوات Drizzle: `npm run db:generate`, `db:migrate`, `db:push`

### نقل البيانات من Supabase

```bash
npm run db:migrate-from-supabase
```

> كلمات مرور المستخدمين لا تُنقل — يُعاد تعيينها بعد النقل.

## المصادقة

- JWT عبر cookie `session` (httpOnly)
- تسجيل الدخول: `/auth` بالبريد أو الهاتف + كلمة المرور
- مستخدم تجريبي يُنشأ تلقائياً عند Seed: `demo@welcome-hub.local` / `demo1234`

## Seed تجريبي

من لوحة التحكم (بيئة التطوير فقط): زر تأكيد قاعدة البيانات وإدخال بيانات تجريبية.

## الاختبارات

```bash
npm run test
npm run test:e2e
```

## الهيكل

- `src/lib/db/` — SQLite + Drizzle + repositories
- `src/lib/auth/` — JWT + RBAC
- `src/lib/knowledge/` — FTS5 search + lifecycle
- `src/lib/storage/` — مرفقات محلية
- `supabase/migrations/` — مرجع PostgreSQL القديم (أرشيف)
