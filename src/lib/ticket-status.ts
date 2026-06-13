/** Ticket status values aligned with DB CHECK constraint (migration 43140). */
export const TICKET_STATUSES = [
  "open",
  "in_progress",
  "resolved_remote",
  "assigned_field",
  "resolved_field",
  "closed",
] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const ticketStatusLabels: Record<TicketStatus, string> = {
  open: "جديدة",
  in_progress: "قيد المعالجة",
  resolved_remote: "محلولة عن بُعد",
  assigned_field: "زيارة ميدانية",
  resolved_field: "حُلّت ميدانيًا",
  closed: "مغلقة",
};

/** Normalize legacy `new` status from older migrations or cached data. */
export function normalizeTicketStatus(status: string): TicketStatus {
  if (status === "new") return "open";
  if ((TICKET_STATUSES as readonly string[]).includes(status)) return status as TicketStatus;
  return "open";
}
