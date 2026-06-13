import { eq, and, or, inArray, desc, asc, sql, type SQL } from "drizzle-orm";
import type { getDb } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { searchKnowledgeRanked } from "@/lib/knowledge/search.server";
import { listStorageFolder, saveUploadedFile } from "@/lib/storage/local-storage.server";

type Db = ReturnType<typeof getDb>;

const tableMap: Record<string, any> = {
  users: schema.users,
  engineers: schema.engineers,
  profiles: schema.profiles,
  user_roles: schema.userRoles,
  product_categories: schema.productCategories,
  brands: schema.brands,
  products: schema.products,
  error_codes: schema.errorCodes,
  customers: schema.customers,
  customer_systems: schema.customerSystems,
  system_assets: schema.systemAssets,
  knowledge_base: schema.knowledgeBase,
  tickets: schema.tickets,
  assignments: schema.assignments,
  attachments: schema.attachments,
  knowledge_feedback: schema.knowledgeFeedback,
  notifications: schema.notifications,
  notification_reads: schema.notificationReads,
  audit_logs: schema.auditLogs,
  error_intelligence_events: schema.errorIntelligenceEvents,
  error_intelligence_alerts: schema.errorIntelligenceAlerts,
};

const camelToSnake: Record<string, string> = {};
const snakeToCamel: Record<string, string> = {};

function buildFieldMaps() {
  for (const table of Object.values(tableMap)) {
    for (const col of Object.values(table)) {
      if (col && typeof col === "object" && "name" in col) {
        const snake = (col as { name: string }).name;
        const camel = snake.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
        camelToSnake[camel] = snake;
        snakeToCamel[snake] = camel;
      }
    }
  }
}
buildFieldMaps();

const BOOL_COLS = new Set(["is_active", "is_helpful", "needs_human_review", "conflict_flag"]);

function toSnakeRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    const snake = camelToSnake[k] ?? k;
    out[snake] = BOOL_COLS.has(snake) && typeof v === "number" ? Boolean(v) : v;
  }
  return out;
}

function toCamelValues(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) {
    const camel = snakeToCamel[k] ?? k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    if (BOOL_COLS.has(k) && typeof v === "boolean") {
      out[camel] = v ? 1 : 0;
    } else if (k === "linked_ticket_ids" && Array.isArray(v)) {
      out[camel] = JSON.stringify(v);
    } else if (k === "details" && v && typeof v === "object") {
      out[camel] = JSON.stringify(v);
    } else {
      out[camel] = v;
    }
  }
  if (!out.id && !values.id) {
    out.id = crypto.randomUUID();
  }
  return out;
}

type Filter = {
  type: "eq" | "neq" | "gte" | "lte" | "in" | "is" | "ilike" | "or";
  field: string;
  value: unknown;
};

function normalizeEqValue(field: string, value: unknown) {
  if (BOOL_COLS.has(field) && typeof value === "boolean") return value ? 1 : 0;
  return value;
}

class QueryBuilder {
  private filters: Filter[] = [];
  private orderField?: string;
  private orderAsc = true;
  private limitN?: number;
  private headOnly = false;
  private singleMode: "maybe" | "single" | null = null;

  constructor(
    private db: Db,
    private tableName: string,
  ) {}

  select(_cols = "*", opts?: { count?: string; head?: boolean }) {
    if (opts?.head) this.headOnly = true;
    return this;
  }

  eq(field: string, value: unknown) {
    this.filters.push({ type: "eq", field, value: normalizeEqValue(field, value) });
    return this;
  }

  neq(field: string, value: unknown) {
    this.filters.push({ type: "neq", field, value });
    return this;
  }

  gte(field: string, value: unknown) {
    this.filters.push({ type: "gte", field, value });
    return this;
  }

  lte(field: string, value: unknown) {
    this.filters.push({ type: "lte", field, value });
    return this;
  }

  in(field: string, values: unknown[]) {
    this.filters.push({ type: "in", field, value: values });
    return this;
  }

  is(field: string, value: null) {
    this.filters.push({ type: "is", field, value });
    return this;
  }

  ilike(field: string, pattern: string) {
    this.filters.push({ type: "ilike", field, value: pattern });
    return this;
  }

  or(expr: string) {
    this.filters.push({ type: "or", field: "", value: expr });
    return this;
  }

  order(field: string, opts?: { ascending?: boolean }) {
    this.orderField = field;
    this.orderAsc = opts?.ascending !== false;
    return this;
  }

  limit(n: number) {
    this.limitN = n;
    return this;
  }

  maybeSingle() {
    this.singleMode = "maybe";
    this.limitN = 1;
    return this.runSelect();
  }

  single() {
    this.singleMode = "single";
    this.limitN = 1;
    return this.runSelect();
  }

  private getTable() {
    const table = tableMap[this.tableName];
    if (!table) throw new Error(`Unknown table: ${this.tableName}`);
    return table;
  }

  private getColumn(field: string) {
    const table = this.getTable();
    const camel = snakeToCamel[field] ?? field;
    const col = table[camel];
    if (!col) throw new Error(`Unknown column ${field} on ${this.tableName}`);
    return col;
  }

  private buildWhere(extra: Filter[] = this.filters): SQL | undefined {
    const conditions: SQL[] = [];

    for (const f of extra) {
      if (f.type === "or") {
        const expr = String(f.value);
        const orConds: SQL[] = [];
        if (expr.includes("ticket_id.eq.")) {
          const ticketId = expr.match(/ticket_id\.eq\.([^,]+)/)?.[1];
          if (ticketId) orConds.push(eq(this.getColumn("ticket_id"), ticketId));
        }
        if (expr.includes("attachable_type.eq.ticket")) {
          const attachId = expr.match(/attachable_id\.eq\.([^)]+)/)?.[1];
          if (attachId) {
            orConds.push(
              and(
                eq(this.getColumn("attachable_type"), "ticket"),
                eq(this.getColumn("attachable_id"), attachId),
              )!,
            );
          }
        }
        if (orConds.length > 0) conditions.push(or(...orConds)!);
        continue;
      }

      const col = this.getColumn(f.field);
      switch (f.type) {
        case "eq":
          conditions.push(eq(col, f.value));
          break;
        case "neq":
          conditions.push(sql`${col} != ${f.value}`);
          break;
        case "gte":
          conditions.push(sql`${col} >= ${f.value}`);
          break;
        case "lte":
          conditions.push(sql`${col} <= ${f.value}`);
          break;
        case "in":
          conditions.push(inArray(col, f.value as unknown[]));
          break;
        case "is":
          conditions.push(sql`${col} IS NULL`);
          break;
        case "ilike":
          conditions.push(sql`lower(${col}) LIKE ${String(f.value).toLowerCase()}`);
          break;
      }
    }

    return conditions.length > 0 ? and(...conditions) : undefined;
  }

  private runSelect(): Promise<{ data: unknown; error: null; count?: number }> {
    const table = this.getTable();
    let query = this.db.select().from(table);
    const where = this.buildWhere();
    if (where) query = query.where(where) as typeof query;

    if (this.orderField) {
      const col = this.getColumn(this.orderField);
      query = (this.orderAsc ? query.orderBy(asc(col)) : query.orderBy(desc(col))) as typeof query;
    }

    if (this.limitN) query = query.limit(this.limitN) as typeof query;

    const rows = query.all().map((r) => toSnakeRow(r as Record<string, unknown>));

    if (this.headOnly) {
      return Promise.resolve({ data: null, error: null, count: rows.length });
    }

    if (this.singleMode === "single") {
      if (rows.length === 0)
        return Promise.resolve({ data: null, error: { message: "No rows found" } as never });
      return Promise.resolve({ data: rows[0], error: null });
    }
    if (this.singleMode === "maybe") {
      return Promise.resolve({ data: rows[0] ?? null, error: null });
    }

    return Promise.resolve({ data: rows, error: null });
  }

  insert(values: Record<string, unknown> | Record<string, unknown>[]) {
    const table = this.getTable();
    const rows = Array.isArray(values) ? values : [values];
    const inserted = rows.map((row) => {
      const camel = toCamelValues(row);
      this.db
        .insert(table)
        .values(camel as any)
        .run();
      return toSnakeRow(camel);
    });

    return {
      select: (_cols?: string) => ({
        single: () => Promise.resolve({ data: inserted[0], error: null }),
        maybeSingle: () => Promise.resolve({ data: inserted[0] ?? null, error: null }),
      }),
      then: (resolve: (v: unknown) => void) => resolve({ data: inserted, error: null }),
    };
  }

  update(values: Record<string, unknown>) {
    const table = this.getTable();
    const camel = toCamelValues(values);
    const baseFilters = [...this.filters];

    const runUpdate = (filters: Filter[]) => {
      const where = this.buildWhere(filters);
      if (!where) throw new Error("Update requires where clause");
      this.db
        .update(table)
        .set(camel as any)
        .where(where)
        .run();
    };

    return {
      eq: (field: string, value: unknown) => {
        const filters = [
          ...baseFilters,
          { type: "eq" as const, field, value: normalizeEqValue(field, value) },
        ];
        runUpdate(filters);
        return {
          select: () => ({
            single: () => {
              const row = this.db
                .select()
                .from(table)
                .where(eq(this.getColumn(field), normalizeEqValue(field, value)))
                .get();
              return Promise.resolve({
                data: row ? toSnakeRow(row as Record<string, unknown>) : null,
                error: null,
              });
            },
          }),
          then: (resolve: (v: unknown) => void) => resolve({ error: null }),
        };
      },
      then: (resolve: (v: unknown) => void) => {
        runUpdate(baseFilters);
        resolve({ error: null });
      },
    };
  }

  delete() {
    const table = this.getTable();
    return {
      eq: (field: string, value: unknown) => {
        const where = this.buildWhere([
          { type: "eq", field, value: normalizeEqValue(field, value) },
        ]);
        if (where) this.db.delete(table).where(where).run();
        return Promise.resolve({ error: null });
      },
    };
  }

  upsert(values: Record<string, unknown> | Record<string, unknown>[]) {
    return this.insert(values);
  }

  then(resolve: (v: unknown) => void) {
    void this.runSelect().then(resolve);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createDbClient(db: Db): any {
  return {
    from(table: string) {
      return new QueryBuilder(db, table);
    },
    rpc(fn: string, params: Record<string, unknown>) {
      if (fn === "search_knowledge_ranked") {
        const data = searchKnowledgeRanked(db, {
          issue_text: params.p_issue_text as string | undefined,
          affected_product_id: params.p_affected_product_id as string | undefined,
          error_code_id: params.p_error_code_id as string | undefined,
          error_code_text: params.p_error_code_text as string | undefined,
          category_id: params.p_category_id as string | undefined,
          customer_system_id: params.p_customer_system_id as string | undefined,
          source: params.p_source as string | undefined,
          min_effectiveness: params.p_min_effectiveness as number | undefined,
          sort_by: params.p_sort_by as string | undefined,
          limit: params.p_limit as number | undefined,
          exclude_knowledge_id: params.p_exclude_knowledge_id as string | undefined,
          lifecycle_state: params.p_lifecycle_state as string | undefined,
          needs_human_review: params.p_needs_human_review as boolean | undefined,
        });
        return Promise.resolve({ data, error: null });
      }
      throw new Error(`Unknown RPC: ${fn}`);
    },
    storage: {
      from(_bucket: string) {
        return {
          list(folder: string, opts?: { search?: string; limit?: number }) {
            const items = listStorageFolder(folder);
            const filtered = opts?.search
              ? items.filter((i) => i.name.includes(opts.search!))
              : items;
            return Promise.resolve({ data: filtered.slice(0, opts?.limit ?? 100), error: null });
          },
          upload(path: string, data: Buffer | Uint8Array) {
            saveUploadedFile(path, data);
            return Promise.resolve({ error: null });
          },
        };
      },
    },
  };
}
