export type AppRole = "support_engineer" | "field_engineer" | "manager";

export type ErrorIntelligenceClassification =
  | "application_error"
  | "validation_error"
  | "workflow_error"
  | "sync_error"
  | "upload_error"
  | "data_consistency_issue"
  | "repeated_operational_issue"
  | "low_effectiveness_knowledge_issue";

export type ErrorIntelligenceSeverity = "low" | "medium" | "high" | "critical";

export type ErrorIntelligenceSource =
  | "runtime"
  | "ticket_workflow"
  | "assignment_workflow"
  | "attachment_workflow"
  | "offline_sync"
  | "knowledge_workflow"
  | "reporting";
