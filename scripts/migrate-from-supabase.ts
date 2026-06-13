/**
 * One-time migration tool: Supabase PostgreSQL → local SQLite.
 * Requires: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in environment.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { initDb } from "../src/lib/db/init";
import { getDb, getRawSqlite } from "../src/lib/db/client";
import { rebuildKnowledgeFts } from "../src/lib/knowledge/search.server";
import { hashPassword } from "../src/lib/auth/password";
import { getAttachmentsDir } from "../src/lib/storage/local-storage.server";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const db = getDb();
const rawDb = getRawSqlite();

const TABLE_ORDER = [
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
  "attachments",
  "knowledge_feedback",
  "notifications",
  "notification_reads",
  "audit_logs",
  "error_intelligence_events",
  "error_intelligence_alerts",
  "profiles",
  "user_roles",
] as const;

function toSqliteValue(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (Array.isArray(value) || (typeof value === "object" && !(value instanceof Date))) {
    return JSON.stringify(value);
  }
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

async function migrateTable(table: string) {
  const { data, error } = await supabase.from(table).select("*");
  if (error) {
    console.warn(`[SKIP] ${table}: ${error.message}`);
    return 0;
  }
  if (!data?.length) return 0;

  const cols = Object.keys(data[0]);
  const placeholders = cols.map(() => "?").join(", ");
  const insert = rawDb.prepare(
    `INSERT OR REPLACE INTO ${table} (${cols.join(", ")}) VALUES (${placeholders})`,
  );

  let count = 0;
  for (const row of data) {
    try {
      insert.run(...cols.map((c) => toSqliteValue((row as Record<string, unknown>)[c])));
      count += 1;
    } catch (e) {
      console.warn(`[ROW] ${table}: ${e instanceof Error ? e.message : e}`);
    }
  }
  return count;
}

async function migrateAuthUsers() {
  const { data, error } = await supabase.auth.admin.listUsers();
  if (error) {
    console.warn(`[SKIP] auth.users: ${error.message}`);
    return 0;
  }

  let count = 0;
  for (const user of data.users) {
    try {
      const unusablePassword = `migrated-reset-required-${crypto.randomUUID()}`;
      const placeholderHash = await hashPassword(unusablePassword);
      rawDb
        .prepare(`INSERT OR REPLACE INTO users (id, email, password_hash) VALUES (?, ?, ?)`)
        .run(user.id, user.email?.toLowerCase() ?? `migrated-${user.id}@local`, placeholderHash);
      count += 1;
    } catch (e) {
      console.warn(`[USER] ${user.id}: ${e instanceof Error ? e.message : e}`);
    }
  }
  return count;
}

async function copyStorage() {
  const dest = getAttachmentsDir();
  const { data: files, error } = await supabase.storage
    .from("field-attachments")
    .list("", { limit: 1000 });
  if (error) {
    console.warn(`[SKIP] storage: ${error.message}`);
    return 0;
  }
  let count = 0;
  for (const file of files ?? []) {
    if (!file.name) continue;
    const { data: blob, error: dlError } = await supabase.storage
      .from("field-attachments")
      .download(file.name);
    if (dlError || !blob) continue;
    const target = path.join(dest, file.name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, Buffer.from(await blob.arrayBuffer()));
    count += 1;
  }
  return count;
}

async function main() {
  console.log("[migrate] Initializing SQLite schema...");
  initDb();

  console.log("[migrate] Migrating auth.users...");
  const usersCount = await migrateAuthUsers();
  console.log(`  users: ${usersCount}`);

  const report: Record<string, number> = {};
  for (const table of TABLE_ORDER) {
    const n = await migrateTable(table);
    report[table] = n;
    console.log(`  ${table}: ${n}`);
  }

  console.log("[migrate] Copying storage files...");
  const filesCount = await copyStorage();
  console.log(`  files: ${filesCount}`);

  console.log("[migrate] Rebuilding FTS index...");
  rebuildKnowledgeFts();

  console.log("\n[migrate] Done.");
  console.log(JSON.stringify({ tables: report, users: usersCount, files: filesCount }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
