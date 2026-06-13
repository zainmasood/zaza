export type HealthScoreResult = {
  score: number;
  level: "good" | "warning" | "critical";
  label: string;
};

const rootCauseSeverity: Record<string, number> = {
  inverter: 20,
  battery: 15,
  panels: 10,
  installation: 8,
  grid: 5,
  misuse: 5,
  settings: 3,
  other: 5,
};

function computeLevel(score: number): HealthScoreResult["level"] {
  if (score >= 70) return "good";
  if (score >= 40) return "warning";
  return "critical";
}

function computeLabel(level: HealthScoreResult["level"]): string {
  if (level === "good") return "ممتاز";
  if (level === "warning") return "يحتاج متابعة";
  return "خطر";
}

export function computeCustomerHealthScore(
  customerId: string,
  tickets: Array<{
    customer_id: string;
    status: string;
    priority: string;
    root_cause?: string | null;
    created_at: string;
  }>,
  systems: Array<{ customer_id: string }>,
): HealthScoreResult {
  const customerTickets = tickets.filter((t) => t.customer_id === customerId);
  const openCount = customerTickets.filter(
    (t) => t.status !== "closed" && t.status !== "resolved_remote",
  ).length;
  const totalCount = customerTickets.length;

  if (totalCount === 0 && !systems.some((s) => s.customer_id === customerId)) {
    return { score: 50, level: "warning", label: "بيانات غير كافية" };
  }

  if (totalCount === 0) {
    return { score: 85, level: "good", label: computeLabel("good") };
  }

  const resolvedCount = totalCount - openCount;
  const resolutionRate = resolvedCount / totalCount;

  const priorityPenalty = customerTickets.reduce((sum, t) => {
    if (t.priority === "critical") return sum + 25;
    if (t.priority === "high") return sum + 15;
    if (t.priority === "medium") return sum + 5;
    return sum;
  }, 0);

  const rootCausePenalty = customerTickets.reduce((sum, t) => {
    if (t.root_cause) return sum + (rootCauseSeverity[t.root_cause] ?? 5);
    return sum;
  }, 0);

  const recencyPenalty = Math.min(
    customerTickets.filter((t) => {
      const daysSince = (Date.now() - new Date(t.created_at).getTime()) / 86400000;
      return daysSince < 30;
    }).length * 5,
    30,
  );

  const baseScore = resolutionRate * 60;
  const deductions = Math.min(priorityPenalty * 0.3 + rootCausePenalty * 0.3 + recencyPenalty, 60);
  const score = Math.max(0, Math.min(100, Math.round(baseScore + 40 - deductions)));

  return { score, level: computeLevel(score), label: computeLabel(computeLevel(score)) };
}

export function computeSystemHealthScore(
  systemId: string,
  tickets: Array<{
    customer_system_id?: string | null;
    status: string;
    priority: string;
    root_cause?: string | null;
    created_at: string;
  }>,
): HealthScoreResult {
  const systemTickets = tickets.filter((t) => t.customer_system_id === systemId);

  if (systemTickets.length === 0) {
    return { score: 85, level: "good", label: computeLabel("good") };
  }

  const openCount = systemTickets.filter(
    (t) => t.status !== "closed" && t.status !== "resolved_remote",
  ).length;
  const resolvedCount = systemTickets.length - openCount;
  const resolutionRate = resolvedCount / systemTickets.length;

  const priorityPenalty =
    systemTickets.reduce((sum, t) => {
      if (t.priority === "critical") return sum + 25;
      if (t.priority === "high") return sum + 15;
      if (t.priority === "medium") return sum + 5;
      return sum;
    }, 0) / Math.max(systemTickets.length, 1);

  const rootCausePenalty =
    systemTickets.reduce((sum, t) => {
      if (t.root_cause) return sum + (rootCauseSeverity[t.root_cause] ?? 5);
      return sum;
    }, 0) / Math.max(systemTickets.length, 1);

  const recentTickets = systemTickets.filter((t) => {
    const daysSince = (Date.now() - new Date(t.created_at).getTime()) / 86400000;
    return daysSince < 30;
  }).length;

  const score = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        resolutionRate * 50 +
          30 -
          priorityPenalty -
          rootCausePenalty -
          Math.min(recentTickets * 8, 30),
      ),
    ),
  );

  return { score, level: computeLevel(score), label: computeLabel(computeLevel(score)) };
}
