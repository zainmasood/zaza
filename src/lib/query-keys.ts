/** Shared TanStack Query keys — use these across pages to avoid stale duplicate caches. */
export const queryKeys = {
  accessContext: ["access-context"] as const,
  phase2Refs: ["phase2-refs"] as const,

  // Engineers
  engineers: ["engineers"] as const,
  engineerDetail: (engineerId: string) => ["engineers", engineerId] as const,
  engineerAssignments: (engineerId: string) => ["engineer-assignments", engineerId] as const,

  // Catalog
  catalog: ["catalog"] as const,

  // Error Codes
  errorCodes: ["error-codes"] as const,
  errorCodeDetail: (errorCodeId: string) => ["error-code-detail", errorCodeId] as const,

  // System Options
  systemOptions: ["system-options"] as const,

  // Tickets
  tickets: (filters?: unknown) =>
    filters ? (["tickets", filters] as const) : (["tickets"] as const),
  ticketDetails: (ticketId: string) => ["ticket-details", ticketId] as const,

  // Assignments
  assignments: ["assignments"] as const,
  assignmentDetails: (assignmentId: string) => ["assignment-details", assignmentId] as const,

  // Customers
  customers: ["customers"] as const,
  customerDetails: (customerId: string) => ["customer-details", customerId] as const,
  customerSystems: ["customer-systems"] as const,

  // Dashboard
  dashboardOverview: ["dashboard-overview"] as const,
  dashboardBundle: ["dashboard-bundle"] as const,
  operationsReport: ["operations-report"] as const,

  // Notifications
  notifications: ["notifications"] as const,

  // Knowledge Base
  knowledgeBase: (filters?: unknown) =>
    filters ? (["knowledge-base", filters] as const) : (["knowledge-base"] as const),

  // Profiles
  profilesForLink: ["profiles-for-link"] as const,
};
