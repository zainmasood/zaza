import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "data", "welcome-hub.db");
const db = new Database(dbPath);

console.log("--- CUSTOMERS ---");
const customers = db.prepare("SELECT id, name, phone FROM customers LIMIT 10").all();
console.log(JSON.stringify(customers, null, 2));

console.log("--- CUSTOMER SYSTEMS ---");
const systems = db
  .prepare("SELECT id, customer_id, system_name FROM customer_systems LIMIT 10")
  .all();
console.log(JSON.stringify(systems, null, 2));
