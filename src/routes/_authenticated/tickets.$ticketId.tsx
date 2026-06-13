import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useAccessContext } from "@/hooks/use-access-context";
import { requireRole } from "@/lib/auth-client";
import { getTicketDetailsBundle, saveTicket } from "@/lib/phase2.functions";
import { hasAnyPermission } from "@/lib/roles";
import { ticketStatusLabels, type TicketStatus } from "@/lib/ticket-status";

export const Route = createFileRoute("/_authenticated/tickets/$ticketId")({
  beforeLoad: async () => {
    await requireRole(["support_engineer", "field_engineer", "manager"]);
  },
  component: TicketDetailsPage,
});

const rootCauseLabels: Record<string, string> = {
  installation: "تركيب",
  battery: "بطارية",
  inverter: "انفرتر",
  panels: "ألواح",
  misuse: "استخدام خاطئ",
  settings: "إعدادات",
  grid: "شبكة",
  other: "أخرى",
};

const EDITABLE_STATUSES: TicketStatus[] = [
  "open",
  "in_progress",
  "resolved_remote",
  "assigned_field",
  "resolved_field",
  "closed",
];

function TicketDetailsPage() {
  const { ticketId } = Route.useParams();
  const queryClient = useQueryClient();
  const detailsFn = useServerFn(getTicketDetailsBundle);
  const saveFn = useServerFn(saveTicket);
  const { data: accessData } = useAccessContext();
  const roles = accessData?.roles ?? [];
  const canManage = hasAnyPermission(roles, ["tickets.manage"]) && !roles.includes("manager");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["ticket-details", ticketId],
    queryFn: () => detailsFn({ data: { ticket_id: ticketId } }),
  });

  const ticket = data?.ticket;
  const [status, setStatus] = useState<TicketStatus>("open");
  const [solutionType, setSolutionType] = useState<string>("");
  const [remoteNotes, setRemoteNotes] = useState("");
  const [rootCause, setRootCause] = useState<string>("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!ticket) return;
    setStatus((ticket.status === "new" ? "open" : ticket.status) as TicketStatus);
    setSolutionType(ticket.solution_type ?? "");
    setRemoteNotes(ticket.remote_solution_notes ?? "");
    setRootCause(ticket.root_cause ?? "");
  }, [ticket]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!ticket || !canManage) return;
    setSaving(true);
    try {
      await saveFn({
        data: {
          id: ticket.id,
          customer_id: ticket.customer_id,
          customer_system_id: ticket.customer_system_id,
          category_id: ticket.category_id,
          error_code_id: ticket.error_code_id,
          ticket_type: ticket.ticket_type as
            | "fault"
            | "inquiry"
            | "preventive_maintenance"
            | "new_installation",
          status,
          priority: ticket.priority as "low" | "medium" | "high" | "critical",
          description: ticket.description,
          affected_product_id: ticket.affected_product_id,
          error_code_text: ticket.error_code_text,
          solution_type: (solutionType || null) as
            | "remote"
            | "field"
            | "bring_to_center"
            | "no_fix_needed"
            | null,
          remote_solution_notes: remoteNotes || null,
          knowledge_base_id: ticket.knowledge_base_id,
          root_cause: (rootCause || null) as
            | "installation"
            | "battery"
            | "inverter"
            | "panels"
            | "misuse"
            | "settings"
            | "grid"
            | "other"
            | null,
        },
      });
      toast.success("تم تحديث التذكرة");
      await queryClient.invalidateQueries({ queryKey: ["ticket-details", ticketId] });
      await queryClient.invalidateQueries({ queryKey: ["tickets"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر حفظ التذكرة");
    } finally {
      setSaving(false);
    }
  };

  const title = ticket?.description.split("\n")[0]?.trim() ?? "تفاصيل التذكرة";

  return (
    <AppShell roles={roles} title="تفاصيل التذكرة">
      {isError ? (
        <div className="space-y-4" dir="rtl">
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-8">
              <p className="text-destructive">تعذر تحميل التذكرة</p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                إعادة المحاولة
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="space-y-4" dir="rtl">
          <div className="flex items-center justify-between gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/tickets">العودة للتذاكر</Link>
            </Button>
            {data?.customer && (
              <Button asChild variant="outline" size="sm">
                <Link to="/customers/$customerId" params={{ customerId: data.customer.id }}>
                  ملف العميل
                </Link>
              </Button>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{isLoading ? "جاري التحميل..." : title}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3 text-sm">
              <div className="rounded border p-3">
                <p className="font-medium">العميل</p>
                <p>{data?.customer?.name ?? "—"}</p>
                <p className="text-muted-foreground">{data?.customer?.phone ?? "—"}</p>
              </div>
              <div className="rounded border p-3">
                <p className="font-medium">النظام</p>
                <p>{data?.system?.system_name ?? "—"}</p>
                <p className="text-muted-foreground">
                  الحالة:{" "}
                  {ticket?.status
                    ? (ticketStatusLabels[
                        (ticket.status === "new" ? "open" : ticket.status) as TicketStatus
                      ] ?? ticket.status)
                    : "—"}
                </p>
              </div>
              <div className="rounded border p-3">
                <p className="font-medium">الأولوية / النوع</p>
                <p>
                  {ticket?.priority ?? "—"} / {ticket?.ticket_type ?? "—"}
                </p>
                <p className="text-muted-foreground">كود العطل: {ticket?.error_code_text ?? "—"}</p>
                <p className="text-muted-foreground">
                  السبب الجذري:{" "}
                  {ticket?.root_cause
                    ? (rootCauseLabels[ticket.root_cause as keyof typeof rootCauseLabels] ??
                      ticket.root_cause)
                    : "—"}
                </p>
              </div>
            </CardContent>
          </Card>

          {ticket && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">الوصف</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm">{ticket.description}</p>
              </CardContent>
            </Card>
          )}

          {canManage && ticket && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">تحديث الحالة</CardTitle>
              </CardHeader>
              <CardContent>
                <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={submit}>
                  <div className="space-y-2">
                    <Label>حالة التذكرة</Label>
                    <Select value={status} onValueChange={(v) => setStatus(v as TicketStatus)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EDITABLE_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {ticketStatusLabels[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>نوع الحل</Label>
                    <Select
                      value={solutionType || "none"}
                      onValueChange={(v) => setSolutionType(v === "none" ? "" : v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="اختر نوع الحل" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">—</SelectItem>
                        <SelectItem value="remote">حل عن بُعد</SelectItem>
                        <SelectItem value="field">حل ميداني</SelectItem>
                        <SelectItem value="bring_to_center">إحضار للمركز</SelectItem>
                        <SelectItem value="no_fix_needed">لا يحتاج إصلاح</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>السبب الجذري</Label>
                    <Select
                      value={rootCause || "none"}
                      onValueChange={(v) => setRootCause(v === "none" ? "" : v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="اختر السبب الجذري" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">غير محدد</SelectItem>
                        <SelectItem value="installation">تركيب</SelectItem>
                        <SelectItem value="battery">بطارية</SelectItem>
                        <SelectItem value="inverter">انفرتر</SelectItem>
                        <SelectItem value="panels">ألواح</SelectItem>
                        <SelectItem value="misuse">استخدام خاطئ</SelectItem>
                        <SelectItem value="settings">إعدادات</SelectItem>
                        <SelectItem value="grid">شبكة</SelectItem>
                        <SelectItem value="other">أخرى</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>ملاحظات الحل عن بُعد</Label>
                    <Textarea
                      value={remoteNotes}
                      onChange={(e) => setRemoteNotes(e.target.value)}
                      rows={3}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Button type="submit" disabled={saving}>
                      {saving ? "جاري الحفظ..." : "حفظ التحديثات"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {data?.assignments && data.assignments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">التكليفات الميدانية</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>المهندس</TableHead>
                      <TableHead>النوع</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>الموعد</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.assignments.map((assignment) => {
                      const engineer = data.engineers.find((e) => e.id === assignment.engineer_id);
                      return (
                        <TableRow key={assignment.id}>
                          <TableCell>{engineer?.name ?? "—"}</TableCell>
                          <TableCell>{assignment.assignment_type}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{assignment.status}</Badge>
                          </TableCell>
                          <TableCell>
                            {assignment.scheduled_date
                              ? new Date(assignment.scheduled_date).toLocaleString("ar-EG")
                              : "—"}
                          </TableCell>
                          <TableCell>
                            <Button asChild size="sm" variant="outline">
                              <Link
                                to="/assignments/$assignmentId"
                                params={{ assignmentId: assignment.id }}
                              >
                                التفاصيل
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </AppShell>
  );
}
