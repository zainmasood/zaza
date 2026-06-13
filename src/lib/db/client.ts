import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const DB_PATH = process.env.SQLITE_DB_PATH || path.join(process.cwd(), "data", "welcome-hub.db");

let _sqlite: Database.Database | undefined;
let _db: ReturnType<typeof drizzle<typeof schema>> | undefined;

function ensureDbDir() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function getRawSqlite(): Database.Database {
  if (!_sqlite) {
    ensureDbDir();
    _sqlite = new Database(DB_PATH);
    _sqlite.pragma("journal_mode = WAL");
    _sqlite.pragma("foreign_keys = ON");
  }
  return _sqlite;
}

export function getDb() {
  if (!_db) _db = drizzle(getRawSqlite(), { schema });
  return _db;
}

export const db = new Proxy({} as ReturnType<typeof getDb>, {
  get(_, prop, receiver) {
    if (!_db) _db = drizzle(getRawSqlite(), { schema });
    return Reflect.get(_db, prop, receiver);
  },
});
