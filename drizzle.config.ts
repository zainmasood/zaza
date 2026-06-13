import { defineConfig } from "drizzle-kit";
import path from "node:path";

const dbPath = process.env.SQLITE_DB_PATH || path.join(process.cwd(), "data", "welcome-hub.db");

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: dbPath,
  },
});
