import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Clock3,
  ExternalLink,
  ListChecks,
  ShieldCheck,
  Ticket,
  Users,
  Wrench,
  Loader2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app/app-shell";
import { PageLoading } from "@/components/app/page-loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAccessContext } from "@/hooks/use-access-context";
import { requireAuthenticatedUser } from "@/lib/auth-client";
import { getDashboardOverview } from "@/lib/phase1.functions";
import {
  confirmDatabaseAndSeedDemo,
  getDashboardBundle,
  getOperationsReport,
} from "@/lib/phase2.functions";
import { queryKeys } from "@/lib/query-keys";

export const Route = createFileRoute("/_authenticated/dashboard")({
  beforeLoad: async () => {
    await requireAuthenticatedUser();
  },
  component: DashboardPage,
});

function DashboardPage() {
  const overviewFn = useServerFn(getDashboardOverview);
  const reportFn = useServerFn(getOperationsReport);
  const bundleFn = useServerFn(getDashboardBundle);
  const seedFn = useServerFn(confirmDatabaseAndSeedDemo);
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedConfirmOpen, setSeedConfirmOpen] = useState(false);
  const [seedResult, setSeedResult] = useState<null | {
    before: Record<string, number>;
    after: Record<string, number>;
  }>(null);
  const { data: accessData } = useAccessContext();
  const primaryRole = accessData?.primaryRole;
  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.dashboardOverview,
    queryFn: () => overviewFn(),
  });

  const { data: bundle, isLoading: bundleLoading } = useQuery({
    queryKey: queryKeys.dashboardBundle,
    queryFn: () => bundleFn(),
  });

  const { data: operations, isLoading: opsLoading } = useQuery({
    queryKey: queryKeys.operationsReport,
    queryFn: () => reportFn(),
    enabled:
      bundle?.includeOperations ??
      (primaryRole === "support_engineer" || primaryRole === "manager"),
  });

  const assignments = bundle?.assignments ?? [];
  const tickets = bundle?.tickets ?? [];

  const roles = accessData?.roles ?? [];

  const runSeed = async () => {
    setSeedConfirmOpen(false);
    setIsSeeding(true);
    try {
      const result = await seedFn();
      setSeedResult({ before: result.before, after: result.after });
      toast.success("تم تجهيز البيانات التجريبية بنجاح");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر تجهيز البيانات التجريبية");
    } finally {
      setIsSeeding(false);
    }
  };

  if (isLoading) {
    return (
      <AppShell roles={roles} title="لوحة التحكم">
        <PageLoading message="جاري تحميل لوحة التحكم..." variant="skeleton" />
      </AppShell>
    );
  }

  if (error || !data) {
    return (
      <AppShell roles={roles} title="لوحة التحكم">
        <div className="rounded-lg border border-destructive/40 bg-card p-6 text-sm text-destructive">
          تعذر تحميل بيانات لوحة التحكم.
        </div>
      </AppShell>
    );
  }

  const loadingOverlay =
    bundleLoading || opsLoading ? (
      <div className="flex items-center justify-center rounded-lg border bg-card/50 p-4 text-sm text-muted-foreground">
        <Loader2 className="ml-2 h-4 w-4 animate-spin" />
        جاري تحميل البيانات التفصيلية...
      </div>
    ) : null;

  const cardsData =
    primaryRole === "field_engineer"
      ? [
          {
            title: "مهامي اليوم",
            value: assignments.filter((item) => {
              if (!item.scheduled_date) return false;
              return new Date(item.scheduled_date).toDateString() === new Date().toDateString();
            }).length,
            icon: Clock3,
          },
          {
            title: "مهام مسندة",
            value:
              operations?.fieldSummary?.assigned_tasks ??
              assignments.filter((item) => item.status === "pending").length,
            icon: ListChecks,
          },
          {
            title: "تقارير معلّقة",
            value: operations?.fieldSummary?.pending_reports ?? 0,
            icon: AlertTriangle,
          },
          {
            title: "مهام مكتملة",
            value: assignments.filter((item) => item.status === "completed").length,
            icon: ShieldCheck,
          },
          {
            title: "زيارات إصلاح",
            value: assignments.filter((item) => item.assignment_type === "repair_visit").length,
            icon: Wrench,
          },
        ]
      : primaryRole === "manager"
        ? [
            {
              title: "تذاكر مفتوحة",
              value:
                operations?.ticketSummary.open ??
                tickets.filter((t) => t.status === "open" || t.status === "new").length,
              icon: AlertTriangle,
            },
            {
              title: "قيد التنفيذ",
              value:
                operations?.ticketSummary.in_progress ??
                tickets.filter((t) => t.status === "in_progress").length,
              icon: Wrench,
            },
            {
              title: "محلولة عن بعد",
              value:
                operations?.ticketSummary.resolved_remote ??
                tickets.filter((t) => t.status === "resolved_remote").length,
              icon: ShieldCheck,
            },
            {
              title: "إسناد ميداني",
              value:
                operations?.ticketSummary.assigned ??
                tickets.filter((t) => t.status === "assigned_field").length,
              icon: ListChecks,
            },
            {
              title: "مغلقة",
              value:
                operations?.ticketSummary.closed ??
                tickets.filter((t) => t.status === "closed").length,
              icon: Ticket,
            },
          ]
        : [
            {
              title: "تذاكر مفتوحة",
              value:
                operations?.ticketSummary.open ??
                tickets.filter((t) => t.status === "open" || t.status === "new").length,
              icon: Ticket,
            },
            {
              title: "قيد التنفيذ",
              value: tickets.filter((t) => t.status === "in_progress").length,
              icon: Wrench,
            },
            {
              title: "مهام متأخرة",
              value: operations?.assignmentSummary.overdue ?? 0,
              icon: Clock3,
            },
            {
              title: "أحدث التذاكر",
              value: operations?.latestTickets?.length ?? 0,
              icon: ListChecks,
            },
            {
              title: "مهندسون متاحون",
              value:
                operations?.availableEngineers?.count ?? data.engineersByAvailability.available,
              icon: Users,
            },
            {
              title: "مغلقة",
              value:
                operations?.ticketSummary.closed ??
                tickets.filter((t) => t.status === "closed").length,
              icon: ShieldCheck,
            },
          ];

  const ticketStatusBadge = (status: string) => {
    if (status === "closed") return <Badge>مغلقة</Badge>;
    if (status === "assigned_field") return <Badge variant="destructive">زيارة ميدانية</Badge>;
    if (status === "resolved_field") return <Badge variant="secondary">حُلّت ميدانيًا</Badge>;
    if (status === "resolved_remote") return <Badge variant="secondary">محلولة عن بُعد</Badge>;
    if (status === "in_progress") return <Badge variant="outline">قيد المعالجة</Badge>;
    if (status === "open" || status === "new") return <Badge variant="outline">جديدة</Badge>;
    return <Badge variant="outline">جديدة</Badge>;
  };

  return (
    <AppShell roles={roles} title="لوحة التحكم">
      <div className="space-y-4">
        {primaryRole === "support_engineer" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">تهيئة قاعدة البيانات التجريبية</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Dialog open={seedConfirmOpen} onOpenChange={setSeedConfirmOpen}>
                <DialogTrigger asChild>
                  <Button disabled={isSeeding}>
                    {isSeeding ? (
                      <>
                        <Loader2 className="ml-1 h-4 w-4 animate-spin" /> جاري التأكيد والـ Seed...
                      </>
                    ) : (
                      "تأكيد الهجرات وإدخال بيانات تجريبية"
                    )}
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>تأكيد تهيئة البيانات التجريبية</DialogTitle>
                    <DialogDescription>
                      سيتم إدخال بيانات تجريبية في قاعدة البيانات. في حال وجود بيانات سابقة، لن يتم
                      تكرارها.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex justify-start gap-2">
                    <Button onClick={runSeed}>تأكيد</Button>
                    <Button variant="outline" onClick={() => setSeedConfirmOpen(false)}>
                      إلغاء
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              {seedResult && (
                <p className="text-xs text-muted-foreground">
                  قبل: تذاكر {seedResult.before.tickets} / تكليفات {seedResult.before.assignments}{" "}
                  &mdash; بعد: تذاكر {seedResult.after.tickets} / تكليفات{" "}
                  {seedResult.after.assignments}
                </p>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="flex flex-wrap items-center gap-2 py-3">
            <span className="text-sm font-medium ml-2">إجراءات سريعة:</span>
            <Button asChild size="sm">
              <Link to="/tickets">تذكرة جديدة</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/customers">عميل جديد</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/assignments">مهمة ميدانية</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/knowledge-base">مادة معرفية</Link>
            </Button>
          </CardContent>
        </Card>

        {loadingOverlay}

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {cardsData.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.title}>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between text-sm font-medium">
                    {card.title}
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-foreground">{card.value}</p>
                </CardContent>
              </Card>
            );
          })}
        </section>

        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">ملخص حالات التذاكر</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { label: "مفتوحة", value: operations?.ticketSummary.open ?? 0 },
                    { label: "قيد التنفيذ", value: operations?.ticketSummary.in_progress ?? 0 },
                    { label: "عن بعد", value: operations?.ticketSummary.resolved_remote ?? 0 },
                    { label: "مُسندة", value: operations?.ticketSummary.assigned ?? 0 },
                    { label: "مغلقة", value: operations?.ticketSummary.closed ?? 0 },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="var(--color-primary)" radius={6} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">ملخص حالات المهام</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: "معلّقة", value: operations?.assignmentSummary.pending ?? 0 },
                      {
                        name: "قيد التنفيذ",
                        value: operations?.assignmentSummary.in_progress ?? 0,
                      },
                      { name: "مكتملة", value: operations?.assignmentSummary.completed ?? 0 },
                      { name: "متأخرة", value: operations?.assignmentSummary.overdue ?? 0 },
                    ]}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    fill="var(--color-secondary)"
                  />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">أكثر أكواد الأعطال تكرارًا</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {(
                operations?.commonErrorCodes ??
                (primaryRole === "manager"
                  ? (operations?.recurringProblems ?? [])
                  : data.topErrorCodes)
              ).length === 0 ? (
                <p className="text-sm text-muted-foreground">لا توجد بيانات كافية بعد.</p>
              ) : (
                (
                  operations?.commonErrorCodes ??
                  (primaryRole === "manager"
                    ? (operations?.recurringProblems ?? [])
                    : data.topErrorCodes)
                ).map((item) => (
                  <Badge key={item.code} variant="secondary">
                    {item.code} &middot; {item.count}
                  </Badge>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {primaryRole === "support_engineer" && (
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">أحدث التذاكر</CardTitle>
              </CardHeader>
              <CardContent className="rounded-md border p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>العميل</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>الأولوية</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(operations?.latestTickets ?? []).slice(0, 6).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                          لا توجد تذاكر حديثة.
                        </TableCell>
                      </TableRow>
                    ) : (
                      (operations?.latestTickets ?? []).slice(0, 6).map((ticket) => (
                        <TableRow key={ticket.id} className="cursor-pointer hover:bg-accent/50">
                          <Link
                            to={"/tickets/$ticketId"}
                            params={{ ticketId: ticket.id }}
                            className="contents"
                          >
                            <TableCell className="max-w-[240px] truncate">
                              {String(ticket.customer_name ?? "")}
                            </TableCell>
                            <TableCell>{ticketStatusBadge(ticket.status)}</TableCell>
                            <TableCell>
                              {ticket.priority === "critical"
                                ? "حرجة"
                                : ticket.priority === "high"
                                  ? "عالية"
                                  : ticket.priority === "medium"
                                    ? "متوسطة"
                                    : "منخفضة"}
                            </TableCell>
                          </Link>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">الموديلات الأكثر إشكالًا</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(operations?.topProblematicModels ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">لا توجد بيانات كافية.</p>
                ) : (
                  (operations?.topProblematicModels ?? []).slice(0, 6).map((item) => (
                    <div
                      key={item.product_id}
                      className="flex items-center justify-between rounded border p-2 text-sm"
                    >
                      <span className="truncate">{item.model}</span>
                      <Badge variant="secondary">{item.totalIssues}</Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </section>
        )}

        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">المنتجات الأكثر تكرارًا بالأعطال</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(operations?.problematicProducts ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">لا توجد بيانات كافية.</p>
              ) : (
                (operations?.problematicProducts ?? []).slice(0, 6).map((item) => (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between rounded border p-2 text-sm"
                  >
                    <span>{item.model}</span>
                    <Badge variant="outline">{item.totalIssues}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">استخدام قاعدة المعرفة</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="mb-2 text-sm font-medium">الأكثر استخدامًا</p>
                <div className="space-y-1">
                  {(operations?.knowledgeBaseUsage?.mostUsedArticles ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">لا توجد بيانات.</p>
                  ) : (
                    (operations?.knowledgeBaseUsage?.mostUsedArticles ?? [])
                      .slice(0, 4)
                      .map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between rounded border p-2 text-xs"
                        >
                          <span className="truncate">{item.title}</span>
                          <Badge variant="secondary">{item.usage_count}</Badge>
                        </div>
                      ))
                  )}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium">الأعلى نجاحًا</p>
                <div className="space-y-1">
                  {(operations?.knowledgeBaseUsage?.highestSuccessArticles ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">لا توجد بيانات.</p>
                  ) : (
                    (operations?.knowledgeBaseUsage?.highestSuccessArticles ?? [])
                      .slice(0, 4)
                      .map((item) => (
                        <div
                          key={`${item.id}-success`}
                          className="flex items-center justify-between rounded border p-2 text-xs"
                        >
                          <span className="truncate">{item.title}</span>
                          <Badge variant="outline">{item.effectiveness_rate}%</Badge>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {primaryRole === "field_engineer" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">وصول سريع للمهام المسندة</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(operations?.fieldSummary?.quick_actions ?? assignments.slice(0, 6)).length === 0 ? (
                <p className="text-sm text-muted-foreground">لا توجد مهام مسندة حاليًا.</p>
              ) : (
                (operations?.fieldSummary?.quick_actions ?? assignments.slice(0, 6)).map(
                  (assignment) => {
                    const assignmentId =
                      "assignment_id" in assignment ? assignment.assignment_id : assignment.id;
                    return (
                      <div
                        key={assignmentId}
                        className="flex items-center justify-between rounded border p-3 text-sm"
                      >
                        <div>
                          <p className="font-medium">
                            {assignment.assignment_type === "repair_visit"
                              ? "زيارة إصلاح"
                              : "تركيب جديد"}
                          </p>
                          <p className="text-muted-foreground">
                            {assignment.scheduled_date
                              ? `موعد: ${new Date(assignment.scheduled_date).toLocaleDateString("ar-EG")}`
                              : "بدون موعد"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {assignment.status === "completed" ? (
                            <Badge>مكتملة</Badge>
                          ) : assignment.status === "in_progress" ? (
                            <Badge variant="secondary">قيد التنفيذ</Badge>
                          ) : assignment.status === "cancelled" ? (
                            <Badge variant="destructive">ملغية</Badge>
                          ) : (
                            <Badge variant="outline">معلّقة</Badge>
                          )}
                          <Link
                            to="/field-task/$assignmentId"
                            params={{ assignmentId }}
                            className="inline-flex items-center gap-1 text-xs text-primary"
                          >
                            فتح
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    );
                  },
                )
              )}
            </CardContent>
          </Card>
        )}

        {primaryRole !== "field_engineer" && (
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">أداء المهندسين (إنجاز/تأخير)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(operations?.engineerPerformance ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">لا توجد بيانات كافية.</p>
                ) : (
                  (operations?.engineerPerformance ?? []).slice(0, 6).map((engineer) => (
                    <div
                      key={engineer.engineer_id}
                      className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 rounded border p-2 text-xs"
                    >
                      <span className="truncate">{engineer.engineer_name}</span>
                      <Badge variant="secondary">مكتمل {engineer.completed}</Badge>
                      <Badge variant="outline">متأخر {engineer.delayed ?? 0}</Badge>
                      <Badge>{engineer.completion_rate ?? 0}%</Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">متوسط زمن الحل</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-3xl font-bold">{operations?.averageResolutionHours ?? 0} ساعة</p>
                <p className="text-sm text-muted-foreground">
                  متوسط الوقت من فتح التذكرة حتى الإغلاق/الحل عن بُعد.
                </p>
                <Link
                  to="/reports/average-resolution-time"
                  className="inline-flex items-center gap-2 text-sm text-primary"
                >
                  عرض تقرير زمن الحل
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </CardContent>
            </Card>
          </section>
        )}
      </div>
    </AppShell>
  );
}
