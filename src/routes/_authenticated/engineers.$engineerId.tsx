import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo } from "react";
import {
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  Wrench,
  Calendar,
  MessageCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Activity,
} from "lucide-react";

import { AppShell } from "@/components/app/app-shell";
import { Badge } from "@/components/ui/badge";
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
import { listEngineers } from "@/lib/phase1.functions";
import { listAssignments } from "@/lib/phase2.functions";
import { formatDate } from "@/lib/format";
import { AssignmentStatusBadge } from "@/components/shared/ticket-status-badge";

export const Route = createFileRoute("/_authenticated/engineers/$engineerId")({
  beforeLoad: async () => {
    await requireRole(["support_engineer", "field_engineer", "manager"]);
  },
  component: EngineerDetailPage,
});

const typeLabels: Record<string, string> = {
  internal: "داخلي",
  external: "خارجي",
  freelancer: "مستقل",
};

const availabilityConfig: Record<string, { label: string; color: string }> = {
  available: {
    label: "متاح",
    color: "border-green-200 bg-green-50 text-green-700",
  },
  busy: {
    label: "مشغول",
    color: "border-yellow-200 bg-yellow-50 text-yellow-700",
  },
  inactive: {
    label: "غير نشط",
    color: "border-gray-200 bg-gray-50 text-gray-700",
  },
};

const assignmentTypeLabels: Record<string, string> = {
  repair_visit: "إصلاح",
  new_installation: "تركيب",
  preventive_maintenance: "صيانة وقائية",
};

function EngineerDetailPage() {
  const { engineerId } = Route.useParams();
  const { data: accessData } = useAccessContext();
  const roles = accessData?.roles ?? [];

  const engineersFn = useServerFn(listEngineers);
  const assignmentsFn = useServerFn(listAssignments);

  const { data: engineers = [], isLoading: engLoading } = useQuery({
    queryKey: ["engineers"],
    queryFn: () => engineersFn(),
  });

  const { data: allAssignments = [], isLoading: assLoading } = useQuery({
    queryKey: ["engineer-assignments"],
    queryFn: () => assignmentsFn(),
  });

  const engineer = engineers.find((e) => e.id === engineerId);

  const engineerAssignments = useMemo(
    () =>
      allAssignments
        .filter((a) => a.engineer_id === engineerId)
        .sort((a, b) => {
          const da = a.scheduled_date ?? "";
          const db = b.scheduled_date ?? "";
          return db.localeCompare(da);
        }),
    [allAssignments, engineerId],
  );

  const stats = useMemo(() => {
    const total = engineerAssignments.length;
    const completed = engineerAssignments.filter((a) =>
      ["completed", "resolved_field"].includes(a.status),
    ).length;
    const inProgress = engineerAssignments.filter((a) =>
      ["in_progress", "en_route", "on_site"].includes(a.status),
    ).length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, rate };
  }, [engineerAssignments]);

  const isLoading = engLoading || assLoading;

  if (isLoading) {
    return (
      <AppShell roles={roles} title="تفاصيل المهندس">
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          جاري التحميل...
        </div>
      </AppShell>
    );
  }

  if (!engineer) {
    return (
      <AppShell roles={roles} title="تفاصيل المهندس">
        <div className="flex flex-col items-center justify-center gap-4 py-20">
          <p className="text-muted-foreground">لم يتم العثور على المهندس.</p>
          <Button variant="outline" asChild>
            <Link to="/engineers">العودة للقائمة</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const avail = availabilityConfig[engineer.availability_status] ?? {
    label: engineer.availability_status,
    color: "",
  };

  return (
    <AppShell roles={roles} title={`المهندس: ${engineer.name}`}>
      <div className="space-y-6">
        {/* Back button */}
        <Button variant="ghost" size="sm" asChild>
          <Link to="/engineers">
            <ArrowRight className="ml-2 h-4 w-4" />
            العودة لقائمة المهندسين
          </Link>
        </Button>

        {/* Profile Card */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between space-y-0">
            <div className="space-y-2">
              <CardTitle className="text-xl">{engineer.name}</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={avail.color}>
                  {avail.label}
                </Badge>
                <Badge variant="secondary">
                  {typeLabels[engineer.type] ?? engineer.type}
                </Badge>
                {engineer.specialization && (
                  <Badge variant="outline">
                    <Wrench className="ml-1 h-3 w-3" />
                    {engineer.specialization}
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {engineer.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <a
                    href={`tel:${engineer.phone}`}
                    className="text-primary hover:underline"
                    dir="ltr"
                  >
                    {engineer.phone}
                  </a>
                </div>
              )}
              {engineer.whatsapp && (
                <div className="flex items-center gap-2 text-sm">
                  <MessageCircle className="h-4 w-4 text-muted-foreground" />
                  <a
                    href={`https://wa.me/${engineer.whatsapp.replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                    dir="ltr"
                  >
                    {engineer.whatsapp}
                  </a>
                </div>
              )}
              {engineer.email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <a
                    href={`mailto:${engineer.email}`}
                    className="text-primary hover:underline"
                    dir="ltr"
                  >
                    {engineer.email}
                  </a>
                </div>
              )}
              {(engineer.governorate || engineer.city) && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {[engineer.governorate, engineer.city]
                      .filter(Boolean)
                      .join(" - ")}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">
                  تاريخ الإضافة: {formatDate(engineer.created_at)}
                </span>
              </div>
            </div>
            {engineer.notes && (
              <div className="mt-4 rounded-lg border bg-muted/50 p-3 text-sm">
                <span className="font-medium">ملاحظات: </span>
                {engineer.notes}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="flex flex-col items-center p-4">
              <BarChart3 className="mb-1 h-5 w-5 text-blue-500" />
              <p className="text-2xl font-bold">{stats.total}</p>
              <p className="text-xs text-muted-foreground">إجمالي المهام</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col items-center p-4">
              <CheckCircle2 className="mb-1 h-5 w-5 text-green-500" />
              <p className="text-2xl font-bold">{stats.completed}</p>
              <p className="text-xs text-muted-foreground">مكتملة</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col items-center p-4">
              <Clock className="mb-1 h-5 w-5 text-yellow-500" />
              <p className="text-2xl font-bold">{stats.inProgress}</p>
              <p className="text-xs text-muted-foreground">قيد التنفيذ</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col items-center p-4">
              <Activity className="mb-1 h-5 w-5 text-purple-500" />
              <p className="text-2xl font-bold">{stats.rate}%</p>
              <p className="text-xs text-muted-foreground">معدل الإنجاز</p>
            </CardContent>
          </Card>
        </div>

        {/* Assignments Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">سجل المهام</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>نوع المهمة</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>الموعد</TableHead>
                  <TableHead>ملاحظات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {engineerAssignments.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-8 text-center text-muted-foreground"
                    >
                      لا توجد مهام مسجلة لهذا المهندس.
                    </TableCell>
                  </TableRow>
                ) : (
                  engineerAssignments.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">
                        {assignmentTypeLabels[a.assignment_type] ??
                          a.assignment_type}
                      </TableCell>
                      <TableCell>
                        <AssignmentStatusBadge status={a.status} />
                      </TableCell>
                      <TableCell>
                        {a.scheduled_date
                          ? formatDate(a.scheduled_date)
                          : "—"}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                        {a.notes || "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
