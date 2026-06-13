import { createServerFn } from "@tanstack/react-start";
import { desc } from "drizzle-orm";

import { requireAuth } from "@/lib/db/middleware";
import { assignments, tickets } from "@/lib/db/schema";
import { getPrimaryRole } from "@/lib/phase2/shared";

export const getDashboardBundle = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    const { db, roles } = context;
    const primaryRole = getPrimaryRole(roles);

    const includeOperations = roles.includes("support_engineer") || roles.includes("manager");
    const includeAssignments =
      roles.includes("support_engineer") || roles.includes("field_engineer");
    const includeTickets = roles.includes("support_engineer") || roles.includes("manager");

    const assignmentRows = includeAssignments
      ? db.select().from(assignments).orderBy(desc(assignments.createdAt)).limit(200).all()
      : [];

    const ticketRows = includeTickets
      ? db.select().from(tickets).orderBy(desc(tickets.createdAt)).limit(200).all()
      : [];

    return {
      roles,
      primaryRole,
      assignments: assignmentRows.map((a) => ({
        id: a.id,
        ticket_id: a.ticketId,
        customer_system_id: a.customerSystemId,
        engineer_id: a.engineerId,
        assignment_type: a.assignmentType,
        scheduled_date: a.scheduledDate,
        status: a.status,
        created_at: a.createdAt,
      })),
      tickets: ticketRows.map((t) => ({
        id: t.id,
        customer_id: t.customerId,
        status: t.status,
        ticket_type: t.ticketType,
        priority: t.priority,
        description: t.description,
        created_at: t.createdAt,
      })),
      includeOperations,
    };
  });
