import { eq, and, sql, type SQL } from "drizzle-orm";
import type { getDb } from "@/lib/db/client";
import { getRawSqlite } from "@/lib/db/client";
import { knowledgeBase, products, brands, errorCodes } from "@/lib/db/schema";

type Db = ReturnType<typeof getDb>;

export type KnowledgeSearchParams = {
  issue_text?: string | null;
  affected_product_id?: string | null;
  error_code_id?: string | null;
  error_code_text?: string | null;
  category_id?: string | null;
  customer_system_id?: string | null;
  source?: string | null;
  min_effectiveness?: number | null;
  sort_by?: string;
  limit?: number;
  exclude_knowledge_id?: string | null;
  lifecycle_state?: string | null;
  needs_human_review?: boolean | null;
};

function normalizeText(value?: string | null) {
  return (value ?? "").trim().toLowerCase();
}

function buildFtsQuery(issueText: string): string {
  const words = normalizeText(issueText)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2)
    .slice(0, 8);
  if (words.length === 0) return "";
  return words.map((w) => `"${w}"`).join(" OR ");
}

export function searchKnowledgeRanked(db: Db, params: KnowledgeSearchParams) {
  const limit = Math.min(Math.max(params.limit ?? 10, 1), 50);
  const sortBy = params.sort_by ?? "relevance";

  let categoryId = params.category_id ?? null;
  if (!categoryId && params.affected_product_id) {
    const product = db
      .select({ categoryId: products.categoryId })
      .from(products)
      .where(eq(products.id, params.affected_product_id))
      .get();
    categoryId = product?.categoryId ?? null;
  }

  let errorCodeNorm = normalizeText(params.error_code_text);
  if (!errorCodeNorm && params.error_code_id) {
    const ec = db
      .select({ code: errorCodes.code })
      .from(errorCodes)
      .where(eq(errorCodes.id, params.error_code_id))
      .get();
    errorCodeNorm = normalizeText(ec?.code);
  }

  const ftsQuery = params.issue_text ? buildFtsQuery(params.issue_text) : "";
  const rawDb = getRawSqlite();

  let candidateIds: string[] | null = null;
  const ftsRanks = new Map<string, number>();

  if (ftsQuery) {
    const ftsRows = rawDb
      .prepare(
        `SELECT kb.id, fts.rank AS rank
         FROM knowledge_fts fts
         JOIN knowledge_base kb ON kb.rowid = fts.rowid
         WHERE knowledge_fts MATCH ?
         ORDER BY rank
         LIMIT ?`,
      )
      .all(ftsQuery, limit * 5) as { id: string; rank: number }[];

    candidateIds = ftsRows.map((r) => r.id);
    ftsRows.forEach((r) => ftsRanks.set(r.id, r.rank));

    if (candidateIds.length === 0) {
      return [];
    }
  }

  let query = db
    .select({
      id: knowledgeBase.id,
      title: knowledgeBase.title,
      issueDescription: knowledgeBase.issueDescription,
      solutionSteps: knowledgeBase.solutionSteps,
      productId: knowledgeBase.productId,
      errorCodeText: knowledgeBase.errorCodeText,
      searchKeywords: knowledgeBase.searchKeywords,
      source: knowledgeBase.source,
      effectivenessRate: knowledgeBase.effectivenessRate,
      successCount: knowledgeBase.successCount,
      partialFailCount: knowledgeBase.partialFailCount,
      failCount: knowledgeBase.failCount,
      usageCountTotal: knowledgeBase.usageCountTotal,
      updatedAt: knowledgeBase.updatedAt,
      freshnessScore: knowledgeBase.freshnessScore,
      lifecycleState: knowledgeBase.lifecycleState,
      qualityScoreV2: knowledgeBase.qualityScoreV2,
      linkedTicketIds: knowledgeBase.linkedTicketIds,
      productModel: products.model,
      brandName: brands.name,
      categoryId: products.categoryId,
    })
    .from(knowledgeBase)
    .leftJoin(products, eq(knowledgeBase.productId, products.id))
    .leftJoin(brands, eq(products.brandId, brands.id));

  const conditions: SQL[] = [];
  if (params.exclude_knowledge_id) {
    conditions.push(sql`${knowledgeBase.id} != ${params.exclude_knowledge_id}`);
  }
  if (params.source) {
    conditions.push(eq(knowledgeBase.source, params.source));
  }
  if (params.lifecycle_state) {
    conditions.push(eq(knowledgeBase.lifecycleState, params.lifecycle_state));
  }
  if (params.needs_human_review != null) {
    conditions.push(eq(knowledgeBase.needsHumanReview, params.needs_human_review ? 1 : 0));
  }
  if (params.min_effectiveness != null) {
    conditions.push(sql`${knowledgeBase.effectivenessRate} >= ${params.min_effectiveness}`);
  }
  if (params.affected_product_id) {
    conditions.push(eq(knowledgeBase.productId, params.affected_product_id));
  }
  if (candidateIds && candidateIds.length > 0) {
    conditions.push(
      sql`${knowledgeBase.id} IN (${sql.join(
        candidateIds.map((id) => sql`${id}`),
        sql`, `,
      )})`,
    );
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as typeof query;
  }

  const rows = query.all();

  const scored = rows.map((row) => {
    const exactProductMatch =
      params.affected_product_id && row.productId === params.affected_product_id ? 1 : 0;
    const exactErrorMatch =
      errorCodeNorm && normalizeText(row.errorCodeText) === errorCodeNorm ? 1 : 0;
    const sameCategoryMatch = categoryId && row.categoryId === categoryId ? 1 : 0;

    let sameSystemHistoryMatch = 0;
    if (params.customer_system_id && row.linkedTicketIds) {
      try {
        const ticketIds: string[] = JSON.parse(row.linkedTicketIds);
        if (ticketIds.length > 0) {
          const match = rawDb
            .prepare(
              `SELECT 1 FROM tickets WHERE customer_system_id = ? AND id IN (${ticketIds.map(() => "?").join(",")}) LIMIT 1`,
            )
            .get(params.customer_system_id, ...ticketIds);
          sameSystemHistoryMatch = match ? 1 : 0;
        }
      } catch {
        /* ignore parse errors */
      }
    }

    const ftsRank = ftsRanks.get(row.id) ?? 0;
    const matchScore =
      exactProductMatch * 40 +
      exactErrorMatch * 35 +
      sameCategoryMatch * 15 +
      sameSystemHistoryMatch * 10 +
      (ftsRank ? Math.abs(ftsRank) * 10 : 0) +
      (row.effectivenessRate ?? 0) * 0.1;

    const reasons: string[] = [];
    if (exactProductMatch) reasons.push("product_match");
    if (exactErrorMatch) reasons.push("error_code_match");
    if (sameCategoryMatch) reasons.push("category_match");
    if (sameSystemHistoryMatch) reasons.push("system_history");
    if (ftsRank) reasons.push("text_relevance");

    return {
      id: row.id,
      title: row.title,
      issue_description: row.issueDescription,
      solution_steps: row.solutionSteps,
      product_id: row.productId,
      product_model: row.productModel,
      brand_name: row.brandName,
      category_id: row.categoryId,
      error_code_text: row.errorCodeText,
      search_keywords: row.searchKeywords,
      source: row.source,
      effectiveness_rate: row.effectivenessRate,
      success_count: row.successCount,
      partial_fail_count: row.partialFailCount,
      fail_count: row.failCount,
      usage_count: row.usageCountTotal ?? row.successCount + row.failCount + row.partialFailCount,
      updated_at: row.updatedAt,
      freshness_score: row.freshnessScore,
      priority_tier:
        exactProductMatch && exactErrorMatch ? 1 : exactProductMatch || exactErrorMatch ? 2 : 3,
      match_score: Number(matchScore.toFixed(2)),
      match_reason: reasons.join(", ") || "general",
      why: {
        exact_product_match: exactProductMatch,
        exact_error_match: exactErrorMatch,
        same_category_match: sameCategoryMatch,
      },
      _sortEffectiveness: row.effectivenessRate ?? 0,
      _sortUpdated: row.updatedAt,
      _sortUsage: row.usageCountTotal ?? 0,
      _sortQuality: row.qualityScoreV2 ?? 0,
    };
  });

  const sorted = [...scored].sort((a, b) => {
    if (sortBy === "newest") return (b._sortUpdated ?? "").localeCompare(a._sortUpdated ?? "");
    if (sortBy === "effectiveness") return b._sortEffectiveness - a._sortEffectiveness;
    if (sortBy === "usage") return b._sortUsage - a._sortUsage;
    if (sortBy === "quality") return b._sortQuality - a._sortQuality;
    return b.match_score - a.match_score;
  });

  return sorted
    .slice(0, limit)
    .map(({ _sortEffectiveness, _sortUpdated, _sortUsage, _sortQuality, ...rest }) => rest);
}

export function rebuildKnowledgeFts() {
  getRawSqlite().exec(`INSERT INTO knowledge_fts(knowledge_fts) VALUES('rebuild')`);
}
