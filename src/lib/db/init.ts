import fs from "node:fs";
import path from "node:path";
import { getRawSqlite } from "./client";

const MIGRATIONS_TABLE = "_migrations";

export function initDb(): void {
  const rawDb = getRawSqlite();

  rawDb.exec(`
    CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const applied = rawDb
    .prepare(`SELECT version FROM ${MIGRATIONS_TABLE} ORDER BY version DESC LIMIT 1`)
    .get() as { version: number } | undefined;
  const currentVersion = applied?.version ?? 0;

  if (currentVersion < 1) {
    const schemaPath = path.join(process.cwd(), "sqlite", "schema.sql");
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, "utf-8");
      applySchemaStatements(rawDb, schema);
      rawDb.prepare(`INSERT INTO ${MIGRATIONS_TABLE} (version) VALUES (1)`).run();
      console.log("[DB] Schema applied (version 1)");
    } else {
      console.warn("[DB] sqlite/schema.sql not found — skipping initial schema");
    }
  }

  if (currentVersion < 2) {
    const schema = `
      CREATE TABLE IF NOT EXISTS system_options (
        id TEXT PRIMARY KEY,
        "group" TEXT NOT NULL,
        label TEXT NOT NULL,
        value TEXT NOT NULL,
        parent_value TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_system_options_group_value ON system_options("group", value);
      CREATE INDEX IF NOT EXISTS idx_system_options_group ON system_options("group");
      CREATE INDEX IF NOT EXISTS idx_system_options_parent ON system_options(parent_value);
      CREATE TRIGGER IF NOT EXISTS trg_system_options_updated_at
        AFTER UPDATE ON system_options
        FOR EACH ROW
      BEGIN
        UPDATE system_options SET updated_at = datetime('now') WHERE id = NEW.id;
      END;
    `;
    applySchemaStatements(rawDb, schema);
    rawDb.prepare(`INSERT INTO ${MIGRATIONS_TABLE} (version) VALUES (2)`).run();
    console.log("[DB] Migration applied (version 2: system_options)");
  }

  if (currentVersion < 3) {
    applyOperationalSchemaCompatibility(rawDb);
    rawDb.prepare(`INSERT INTO ${MIGRATIONS_TABLE} (version) VALUES (3)`).run();
    console.log("[DB] Migration applied (version 3: operational schema compatibility)");
  }
}

function prepareSchema(schema: string): string {
  return schema.replace(/CREATE TRIGGER IF NOT EXISTS[\s\S]*?END;/gi, (block) => {
    if (
      /SET\s+NEW\./i.test(block) ||
      /\bIF\s+NEW\./i.test(block) ||
      /\bIF\s+NEW\s+status/i.test(block)
    ) {
      return "-- trigger moved to application layer\n";
    }
    return block;
  });
}

function applySchemaStatements(rawDb: ReturnType<typeof getRawSqlite>, schema: string) {
  const prepared = prepareSchema(schema);
  rawDb.exec(prepared);
}

function getTableSql(rawDb: ReturnType<typeof getRawSqlite>, tableName: string): string {
  const row = rawDb
    .prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?`)
    .get(tableName) as { sql?: string } | undefined;
  return row?.sql ?? "";
}

function rebuildTicketsTable(rawDb: ReturnType<typeof getRawSqlite>) {
  const hasRootCause = rawDb
    .prepare(`PRAGMA table_info(tickets)`)
    .all()
    .some((row) => (row as { name: string }).name === "root_cause");
  const rootCauseExpr = hasRootCause
    ? `CASE WHEN root_cause IN ('installation', 'battery', 'inverter', 'panels', 'misuse', 'settings', 'grid', 'other') THEN root_cause ELSE NULL END`
    : `NULL`;

  rawDb.exec(`
    DROP TABLE IF EXISTS tickets_v3_migration;
    CREATE TABLE tickets_v3_migration (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
      customer_system_id TEXT REFERENCES customer_systems(id) ON DELETE SET NULL,
      ticket_type TEXT NOT NULL CHECK (ticket_type IN ('fault', 'inquiry', 'preventive_maintenance', 'new_installation')),
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved_remote', 'assigned_field', 'resolved_field', 'closed')),
      priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
      description TEXT NOT NULL,
      affected_product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
      error_code_text TEXT,
      category_id TEXT REFERENCES product_categories(id) ON DELETE SET NULL,
      error_code_id TEXT REFERENCES error_codes(id) ON DELETE SET NULL,
      solution_type TEXT CHECK (solution_type IN ('remote', 'field', 'bring_to_center', 'no_fix_needed')),
      remote_solution TEXT,
      remote_solution_notes TEXT,
      root_cause TEXT CHECK (root_cause IS NULL OR root_cause IN ('installation', 'battery', 'inverter', 'panels', 'misuse', 'settings', 'grid', 'other')),
      knowledge_base_id TEXT REFERENCES knowledge_base(id) ON DELETE SET NULL,
      created_by TEXT,
      resolved_by TEXT,
      resolved_at TEXT,
      status_reason TEXT,
      status_updated_by TEXT,
      status_updated_at TEXT,
      closed_at TEXT,
      archive_tags TEXT NOT NULL DEFAULT '[]',
      classification_metadata TEXT NOT NULL DEFAULT '{}',
      archiving_freshness_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    INSERT INTO tickets_v3_migration (
      id, customer_id, customer_system_id, ticket_type, status, priority, description,
      affected_product_id, error_code_text, category_id, error_code_id, solution_type,
      remote_solution, remote_solution_notes, root_cause, knowledge_base_id, created_by,
      resolved_by, resolved_at, status_reason, status_updated_by, status_updated_at,
      closed_at, archive_tags, classification_metadata, archiving_freshness_at, created_at, updated_at
    )
    SELECT
      id,
      customer_id,
      customer_system_id,
      CASE WHEN ticket_type IN ('fault', 'inquiry', 'preventive_maintenance', 'new_installation') THEN ticket_type ELSE 'fault' END,
      CASE WHEN status = 'new' THEN 'open' WHEN status IN ('open', 'in_progress', 'resolved_remote', 'assigned_field', 'resolved_field', 'closed') THEN status ELSE 'open' END,
      CASE WHEN priority IN ('low', 'medium', 'high', 'critical') THEN priority ELSE 'medium' END,
      description,
      affected_product_id,
      error_code_text,
      category_id,
      error_code_id,
      solution_type,
      remote_solution,
      remote_solution_notes,
      ${rootCauseExpr},
      knowledge_base_id,
      created_by,
      resolved_by,
      resolved_at,
      status_reason,
      status_updated_by,
      status_updated_at,
      closed_at,
      archive_tags,
      classification_metadata,
      archiving_freshness_at,
      created_at,
      updated_at
    FROM tickets;
    DROP TABLE tickets;
    ALTER TABLE tickets_v3_migration RENAME TO tickets;
    CREATE INDEX IF NOT EXISTS idx_tickets_customer_id ON tickets(customer_id);
    CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
    CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
    CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at);
    CREATE INDEX IF NOT EXISTS idx_tickets_affected_product_id ON tickets(affected_product_id);
    CREATE INDEX IF NOT EXISTS idx_tickets_category_id ON tickets(category_id);
    CREATE INDEX IF NOT EXISTS idx_tickets_error_code_id ON tickets(error_code_id);
    CREATE INDEX IF NOT EXISTS idx_tickets_error_code_text ON tickets(error_code_text);
  `);
}

function rebuildAssignmentsTable(rawDb: ReturnType<typeof getRawSqlite>) {
  rawDb.exec(`
    DROP TABLE IF EXISTS assignments_v3_migration;
    CREATE TABLE assignments_v3_migration (
      id TEXT PRIMARY KEY,
      ticket_id TEXT REFERENCES tickets(id) ON DELETE SET NULL,
      customer_system_id TEXT REFERENCES customer_systems(id) ON DELETE SET NULL,
      engineer_id TEXT NOT NULL REFERENCES engineers(id) ON DELETE RESTRICT,
      assigned_by TEXT,
      assignment_type TEXT NOT NULL CHECK (assignment_type IN ('repair_visit', 'installation', 'new_installation')),
      scheduled_date TEXT,
      started_at TEXT,
      completed_at TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
      work_done TEXT,
      difficulties TEXT,
      recommendations TEXT,
      submitted_at TEXT,
      synced_at TEXT,
      archive_tags TEXT NOT NULL DEFAULT '[]',
      classification_metadata TEXT NOT NULL DEFAULT '{}',
      archiving_freshness_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      CHECK (ticket_id IS NOT NULL OR customer_system_id IS NOT NULL)
    );
    INSERT INTO assignments_v3_migration (
      id, ticket_id, customer_system_id, engineer_id, assigned_by, assignment_type,
      scheduled_date, started_at, completed_at, status, work_done, difficulties,
      recommendations, submitted_at, synced_at, archive_tags, classification_metadata,
      archiving_freshness_at, created_at, updated_at
    )
    SELECT
      id,
      ticket_id,
      customer_system_id,
      engineer_id,
      assigned_by,
      CASE WHEN assignment_type IN ('repair_visit', 'installation', 'new_installation') THEN assignment_type ELSE 'repair_visit' END,
      scheduled_date,
      started_at,
      completed_at,
      CASE WHEN status IN ('pending', 'in_progress', 'completed', 'cancelled') THEN status ELSE 'pending' END,
      work_done,
      difficulties,
      recommendations,
      submitted_at,
      synced_at,
      archive_tags,
      classification_metadata,
      archiving_freshness_at,
      created_at,
      updated_at
    FROM assignments;
    DROP TABLE assignments;
    ALTER TABLE assignments_v3_migration RENAME TO assignments;
    CREATE INDEX IF NOT EXISTS idx_assignments_ticket_id ON assignments(ticket_id);
    CREATE INDEX IF NOT EXISTS idx_assignments_engineer_id ON assignments(engineer_id);
    CREATE INDEX IF NOT EXISTS idx_assignments_status ON assignments(status);
    CREATE INDEX IF NOT EXISTS idx_assignments_scheduled_date ON assignments(scheduled_date);
  `);
}

function rebuildUserRolesTable(rawDb: ReturnType<typeof getRawSqlite>) {
  rawDb.exec(`
    DROP TABLE IF EXISTS user_roles_v3_migration;
    CREATE TABLE user_roles_v3_migration (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('support_engineer', 'field_engineer', 'manager')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, role)
    );
    INSERT OR IGNORE INTO user_roles_v3_migration (id, user_id, role, created_at)
    SELECT id, user_id, role, created_at
    FROM user_roles
    WHERE EXISTS (SELECT 1 FROM users WHERE users.id = user_roles.user_id)
      AND role IN ('support_engineer', 'field_engineer', 'manager');
    DROP TABLE user_roles;
    ALTER TABLE user_roles_v3_migration RENAME TO user_roles;
  `);
}

function applyOperationalSchemaCompatibility(rawDb: ReturnType<typeof getRawSqlite>) {
  const ticketsSql = getTableSql(rawDb, "tickets");
  const assignmentsSql = getTableSql(rawDb, "assignments");
  const userRolesSql = getTableSql(rawDb, "user_roles");
  if (!ticketsSql || !assignmentsSql || !userRolesSql) return;

  const shouldRebuildTickets =
    !ticketsSql.includes("root_cause") ||
    !ticketsSql.includes("new_installation") ||
    !ticketsSql.includes("critical");
  const shouldRebuildAssignments = !assignmentsSql.includes("new_installation");
  const shouldRebuildUserRoles = !userRolesSql.includes("REFERENCES users");

  if (!shouldRebuildTickets && !shouldRebuildAssignments && !shouldRebuildUserRoles) return;

  rawDb.exec("PRAGMA foreign_keys = OFF");
  try {
    if (shouldRebuildTickets) rebuildTicketsTable(rawDb);
    if (shouldRebuildAssignments) rebuildAssignmentsTable(rawDb);
    if (shouldRebuildUserRoles) rebuildUserRolesTable(rawDb);
  } finally {
    rawDb.exec("PRAGMA foreign_keys = ON");
  }

  const violations = rawDb.prepare("PRAGMA foreign_key_check").all();
  if (violations.length > 0) {
    throw new Error(`DB migration v3 left foreign key violations: ${JSON.stringify(violations)}`);
  }
}
