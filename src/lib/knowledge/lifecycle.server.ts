import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db/client";
import { knowledgeBase, knowledgeFeedback } from "@/lib/db/schema";

type Db = ReturnType<typeof getDb>;

function calculateEffectivenessRate(successCount: number, failCount: number) {
  const total = successCount + failCount;
  if (total === 0) return 0;
  return Number(((successCount / total) * 100).toFixed(2));
}

export function recomputeKnowledgeLifecycle(db: Db, knowledgeBaseId: string) {
  const feedbackRows = db
    .select({ rating: knowledgeFeedback.rating })
    .from(knowledgeFeedback)
    .where(eq(knowledgeFeedback.knowledgeBaseId, knowledgeBaseId))
    .all();

  const currentArticle = db
    .select({ lifecycleState: knowledgeBase.lifecycleState })
    .from(knowledgeBase)
    .where(eq(knowledgeBase.id, knowledgeBaseId))
    .get();

  const successCount = feedbackRows.filter((r) => r.rating === "success").length;
  const failCount = feedbackRows.filter((r) => r.rating === "failure").length;
  const partialCount = feedbackRows.filter((r) => r.rating === "partial").length;
  const effectivenessRate = calculateEffectivenessRate(successCount, failCount);
  const usageCountTotal = successCount + failCount + partialCount;
  const nowIso = new Date().toISOString();

  let lifecycleState: "draft" | "verified" | "needs_review" | "low_confidence" | "archived" =
    "draft";
  if (currentArticle?.lifecycleState === "archived") lifecycleState = "archived";
  else if (usageCountTotal === 0) lifecycleState = "draft";
  else if (effectivenessRate < 35 || failCount >= successCount + 2)
    lifecycleState = "low_confidence";
  else if (effectivenessRate < 65 || (failCount > 0 && failCount >= successCount))
    lifecycleState = "needs_review";
  else lifecycleState = "verified";

  db.update(knowledgeBase)
    .set({
      successCount,
      failCount,
      partialFailCount: partialCount,
      effectivenessRate,
      usageCountTotal,
      lastUsedAt: usageCountTotal > 0 ? nowIso : null,
      lastSuccessAt: successCount > 0 ? nowIso : null,
      lastFailureAt: failCount > 0 ? nowIso : null,
      lifecycleState,
      verificationState: lifecycleState === "verified" ? "verified" : "needs_review",
      reviewState: lifecycleState === "verified" ? "approved" : "pending",
      needsHumanReview:
        lifecycleState === "needs_review" || lifecycleState === "low_confidence" ? 1 : 0,
      reviewPriority:
        lifecycleState === "archived"
          ? 0
          : lifecycleState === "low_confidence"
            ? 85
            : lifecycleState === "needs_review"
              ? 65
              : lifecycleState === "draft"
                ? 30
                : 10,
      declineScore:
        usageCountTotal === 0
          ? 0
          : Number(
              Math.min(
                1,
                Math.max(0, (failCount - successCount) / Math.max(1, usageCountTotal)),
              ).toFixed(2),
            ),
      qualityScoreV2: Number(
        Math.min(
          1,
          Math.max(
            0,
            0.2 + (effectivenessRate / 100) * 0.55 + (Math.min(usageCountTotal, 20) / 20) * 0.25,
          ),
        ).toFixed(2),
      ),
    })
    .where(eq(knowledgeBase.id, knowledgeBaseId))
    .run();

  return { successCount, failCount, partialCount, effectivenessRate };
}
