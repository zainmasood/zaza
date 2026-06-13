import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { AppShell } from "@/components/app/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAccessContext } from "@/hooks/use-access-context";
import { requireRole } from "@/lib/auth-client";
import { getOperationsReport } from "@/lib/phase2.functions";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/reports/engineer-performance")({
  beforeLoad: async () => {
    await requireRole(["support_engineer", "manager"]);
  },
  component: EngineerPerformanceReportPage,
});

function EngineerPerformanceReportPage() {
  const reportFn = useServerFn(getOperationsReport);
  const { data: accessData } = useAccessContext();
  const roles = accessData?.roles ?? [];
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["report-engineer-performance"],
    queryFn: () => reportFn(),
  });

  if (isLoading) {
    return (
      <AppShell roles={roles} title="تقرير أداء المهندسين">
        <div className="flex items-center justify-center rounded-lg border bg-card p-12 text-sm text-muted-foreground">
          <Loader2 className="ml-2 h-5 w-5 animate-spin" />
          جاري تحميل التقرير...
        </div>
      </AppShell>
    );
  }

  if (error || !data) {
    return (
      <AppShell roles={roles} title="تقرير أداء المهندسين">
        <div className="flex flex-col items-center gap-3 rounded-lg border border-destructive/40 bg-card p-12 text-sm text-destructive">
          <span>تعذر تحميل التقرير.</span>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            إعادة المحاولة
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell roles={roles} title="تقرير أداء المهندسين">
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">نسبة الإنجاز لكل مهندس</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.engineerPerformance ?? []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="engineer_name" hide />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar
                  dataKey="completion_rate"
                  fill="var(--color-primary)"
                  name="معدل الإنجاز %"
                  radius={6}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">تفاصيل الأداء</CardTitle>
          </CardHeader>
          <CardContent className="rounded-lg border p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>المهندس</TableHead>
                  <TableHead>إجمالي المهام</TableHead>
                  <TableHead>مكتملة</TableHead>
                  <TableHead>متأخرة</TableHead>
                  <TableHead>الإنجاز</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data.engineerPerformance ?? []).map((item) => (
                  <TableRow key={item.engineer_id}>
                    <TableCell>{item.engineer_name}</TableCell>
                    <TableCell>{item.total}</TableCell>
                    <TableCell>{item.completed}</TableCell>
                    <TableCell>{item.delayed ?? 0}</TableCell>
                    <TableCell>{item.completion_rate}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
