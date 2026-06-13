import { Badge } from "@/components/ui/badge";

const TICKET_STATUS_MAP: Record<string, { label: string; color: string }> = {
  open: { label: "مفتوحة", color: "border-blue-200 bg-blue-50 text-blue-700" },
  in_progress: { label: "قيد المعالجة", color: "border-yellow-200 bg-yellow-50 text-yellow-700" },
  resolved_remote: {
    label: "تم الحل عن بعد",
    color: "border-green-200 bg-green-50 text-green-700",
  },
  assigned_field: { label: "تم التكليف", color: "border-purple-200 bg-purple-50 text-purple-700" },
  resolved_field: {
    label: "تم الحل ميدانياً",
    color: "border-green-200 bg-green-50 text-green-700",
  },
  closed: { label: "مغلقة", color: "border-gray-200 bg-gray-50 text-gray-700" },
};

const ASSIGNMENT_STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: "بانتظار", color: "border-yellow-200 bg-yellow-50 text-yellow-700" },
  in_progress: { label: "قيد التنفيذ", color: "border-blue-200 bg-blue-50 text-blue-700" },
  en_route: { label: "في الطريق", color: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  on_site: { label: "في الموقع", color: "border-purple-200 bg-purple-50 text-purple-700" },
  completed: { label: "مكتملة", color: "border-green-200 bg-green-50 text-green-700" },
  cancelled: { label: "ملغاة", color: "border-red-200 bg-red-50 text-red-700" },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function TicketStatusBadge({ status, className = "" }: StatusBadgeProps) {
  const config = TICKET_STATUS_MAP[status] ?? { label: status, color: "" };
  return (
    <Badge variant="outline" className={`${config.color} ${className}`}>
      {config.label}
    </Badge>
  );
}

export function AssignmentStatusBadge({ status, className = "" }: StatusBadgeProps) {
  const config = ASSIGNMENT_STATUS_MAP[status] ?? { label: status, color: "" };
  return (
    <Badge variant="outline" className={`${config.color} ${className}`}>
      {config.label}
    </Badge>
  );
}
