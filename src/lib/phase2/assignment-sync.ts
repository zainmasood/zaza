import type { TicketStatus } from "@/lib/ticket-status";

export function mapAssignmentStatusToTicketStatus(
  status: "pending" | "in_progress" | "completed" | "cancelled",
): TicketStatus {
  if (status === "completed") return "resolved_field";
  if (status === "in_progress") return "in_progress";
  if (status === "pending") return "assigned_field";
  if (status === "cancelled") return "open";
  return "in_progress";
}
