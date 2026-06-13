import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, real, uniqueIndex, index } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const engineers = sqliteTable(
  "engineers",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    phone: text("phone"),
    whatsapp: text("whatsapp"),
    email: text("email"),
    governorate: text("governorate"),
    city: text("city"),
    specialization: text("specialization"),
    type: text("type").notNull().default("internal"),
    availabilityStatus: text("availability_status").notNull().default("available"),
    notes: text("notes"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_engineers_availability_status").on(table.availabilityStatus),
    index("idx_engineers_governorate").on(table.governorate),
  ],
);

export const profiles = sqliteTable(
  "profiles",
  {
    id: text("id").primaryKey(),
    fullName: text("full_name").notNull().default("مستخدم جديد"),
    phone: text("phone").unique(),
    email: text("email"),
    engineerId: text("engineer_id").references(() => engineers.id, { onDelete: "set null" }),
    isActive: integer("is_active").notNull().default(1),
    roleOverride: text("role_override"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [index("idx_profiles_engineer_id").on(table.engineerId)],
);

export const userRoles = sqliteTable(
  "user_roles",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex("idx_user_roles_user_role").on(table.userId, table.role)],
);

export const productCategories = sqliteTable("product_categories", {
  id: text("id").primaryKey(),
  nameAr: text("name_ar").notNull(),
  slug: text("slug").notNull().unique(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const brands = sqliteTable(
  "brands",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    categoryId: text("category_id")
      .notNull()
      .references(() => productCategories.id, { onDelete: "restrict" }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("idx_brands_name_category").on(table.name, table.categoryId),
    index("idx_brands_category_id").on(table.categoryId),
  ],
);

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    categoryId: text("category_id")
      .notNull()
      .references(() => productCategories.id, { onDelete: "restrict" }),
    brandId: text("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "restrict" }),
    model: text("model").notNull(),
    description: text("description"),
    isActive: integer("is_active").notNull().default(1),
    normalizedModel: text("normalized_model"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("idx_products_brand_model").on(table.brandId, table.model),
    index("idx_products_category_id").on(table.categoryId),
    index("idx_products_brand_id").on(table.brandId),
    index("idx_products_is_active").on(table.isActive),
    index("idx_products_normalized_model").on(table.normalizedModel),
  ],
);

export const errorCodes = sqliteTable(
  "error_codes",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    code: text("code").notNull(),
    category: text("category").notNull(),
    description: text("description"),
    commonCauses: text("common_causes"),
    recommendedSolution: text("recommended_solution"),
    occurrencesCount: integer("occurrences_count").notNull().default(0),
    normalizedCode: text("normalized_code"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("idx_error_codes_product_code").on(table.productId, table.code),
    index("idx_error_codes_product_id").on(table.productId),
    index("idx_error_codes_code").on(table.code),
    index("idx_error_codes_category").on(table.category),
    index("idx_error_codes_normalized_code").on(table.normalizedCode),
  ],
);

export const customers = sqliteTable(
  "customers",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    phone: text("phone").notNull().unique(),
    governorate: text("governorate"),
    city: text("city"),
    address: text("address"),
    locationCoordinates: text("location_coordinates"),
    notes: text("notes"),
    normalizedName: text("normalized_name"),
    createdBy: text("created_by"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_customers_phone").on(table.phone),
    index("idx_customers_name").on(table.name),
    index("idx_customers_normalized_name").on(table.normalizedName),
  ],
);

export const customerSystems = sqliteTable(
  "customer_systems",
  {
    id: text("id").primaryKey(),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    systemName: text("system_name").notNull(),
    installationDate: text("installation_date"),
    status: text("status").notNull().default("active"),
    notes: text("notes"),
    normalizedSystemName: text("normalized_system_name"),
    createdBy: text("created_by"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("idx_customer_systems_customer_name").on(table.customerId, table.systemName),
    index("idx_customer_systems_customer_id").on(table.customerId),
    index("idx_customer_systems_normalized_system_name").on(table.normalizedSystemName),
  ],
);

export const systemAssets = sqliteTable(
  "system_assets",
  {
    id: text("id").primaryKey(),
    customerSystemId: text("customer_system_id")
      .notNull()
      .references(() => customerSystems.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull().default(1),
    serialNumber: text("serial_number"),
    warrantyStatus: text("warranty_status").notNull().default("unknown"),
    notes: text("notes"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_system_assets_customer_system_id").on(table.customerSystemId),
    index("idx_system_assets_product_id").on(table.productId),
  ],
);

export const knowledgeBase = sqliteTable(
  "knowledge_base",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    issueDescription: text("issue_description"),
    solutionSteps: text("solution_steps"),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    errorCodeText: text("error_code_text"),
    searchKeywords: text("search_keywords"),
    source: text("source").notNull().default("manual"),
    linkedTicketIds: text("linked_ticket_ids").notNull().default("[]"),
    successCount: integer("success_count").notNull().default(0),
    failCount: integer("fail_count").notNull().default(0),
    partialCount: integer("partial_count").notNull().default(0),
    partialFailCount: integer("partial_fail_count").notNull().default(0),
    effectivenessRate: real("effectiveness_rate").notNull().default(0),
    createdBy: text("created_by"),
    normalizedTags: text("normalized_tags").notNull().default("[]"),
    classificationMetadata: text("classification_metadata").notNull().default("{}"),
    contentSource: text("content_source").notNull().default("manual"),
    derivedResolutionType: text("derived_resolution_type"),
    verificationState: text("verification_state").notNull().default("needs_review"),
    reviewState: text("review_state").notNull().default("pending"),
    confidenceLevel: text("confidence_level").notNull().default("medium"),
    confidenceScore: real("confidence_score").notNull().default(0.5),
    dedupeSignature: text("dedupe_signature"),
    duplicateOf: text("duplicate_of").references(() => knowledgeBase.id, {
      onDelete: "set null",
    }),
    qualityScore: real("quality_score").notNull().default(0.5),
    freshnessScore: real("freshness_score").notNull().default(0.5),
    lastEnrichedAt: text("last_enriched_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    lastReviewedAt: text("last_reviewed_at"),
    lifecycleState: text("lifecycle_state").notNull().default("draft"),
    usageCountTotal: integer("usage_count_total").notNull().default(0),
    lastUsedAt: text("last_used_at"),
    lastSuccessAt: text("last_success_at"),
    lastFailureAt: text("last_failure_at"),
    duplicateSimilarityScore: real("duplicate_similarity_score").notNull().default(0),
    conflictFlag: integer("conflict_flag").notNull().default(0),
    qualityScoreV2: real("quality_score_v2").notNull().default(0.5),
    declineScore: real("decline_score").notNull().default(0),
    reviewPriority: integer("review_priority").notNull().default(0),
    needsHumanReview: integer("needs_human_review").notNull().default(0),
    reviewNotes: text("review_notes"),
    archivedAt: text("archived_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_knowledge_base_product_id").on(table.productId),
    index("idx_knowledge_base_error_code_text").on(table.errorCodeText),
    index("idx_knowledge_base_search_keywords").on(table.searchKeywords),
    index("idx_knowledge_base_dedupe_signature").on(table.dedupeSignature),
    index("idx_knowledge_base_review_state").on(table.reviewState, table.verificationState),
    index("idx_knowledge_base_lifecycle_state").on(table.lifecycleState),
    index("idx_knowledge_base_review_queue").on(
      table.needsHumanReview,
      table.reviewPriority,
      table.updatedAt,
    ),
    index("idx_knowledge_base_last_success_at").on(table.lastSuccessAt),
    index("idx_knowledge_base_quality_v2").on(table.qualityScoreV2),
    index("idx_knowledge_base_product_error_updated").on(
      table.productId,
      table.errorCodeText,
      table.updatedAt,
    ),
    index("idx_knowledge_base_effective_updated").on(table.effectivenessRate, table.updatedAt),
  ],
);

export const tickets = sqliteTable(
  "tickets",
  {
    id: text("id").primaryKey(),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    customerSystemId: text("customer_system_id").references(() => customerSystems.id, {
      onDelete: "set null",
    }),
    ticketType: text("ticket_type").notNull(),
    status: text("status").notNull().default("open"),
    priority: text("priority").notNull().default("medium"),
    description: text("description").notNull(),
    affectedProductId: text("affected_product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    errorCodeText: text("error_code_text"),
    categoryId: text("category_id").references(() => productCategories.id, {
      onDelete: "set null",
    }),
    errorCodeId: text("error_code_id").references(() => errorCodes.id, { onDelete: "set null" }),
    solutionType: text("solution_type"),
    remoteSolution: text("remote_solution"),
    remoteSolutionNotes: text("remote_solution_notes"),
    rootCause: text("root_cause"),
    knowledgeBaseId: text("knowledge_base_id").references(() => knowledgeBase.id, {
      onDelete: "set null",
    }),
    createdBy: text("created_by"),
    resolvedBy: text("resolved_by"),
    resolvedAt: text("resolved_at"),
    statusReason: text("status_reason"),
    statusUpdatedBy: text("status_updated_by"),
    statusUpdatedAt: text("status_updated_at"),
    closedAt: text("closed_at"),
    archiveTags: text("archive_tags").notNull().default("[]"),
    classificationMetadata: text("classification_metadata").notNull().default("{}"),
    archivingFreshnessAt: text("archiving_freshness_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_tickets_customer_id").on(table.customerId),
    index("idx_tickets_status").on(table.status),
    index("idx_tickets_priority").on(table.priority),
    index("idx_tickets_created_at").on(table.createdAt),
    index("idx_tickets_affected_product_id").on(table.affectedProductId),
    index("idx_tickets_category_id").on(table.categoryId),
    index("idx_tickets_error_code_id").on(table.errorCodeId),
    index("idx_tickets_error_code_text").on(table.errorCodeText),
  ],
);

export const assignments = sqliteTable(
  "assignments",
  {
    id: text("id").primaryKey(),
    ticketId: text("ticket_id").references(() => tickets.id, { onDelete: "set null" }),
    customerSystemId: text("customer_system_id").references(() => customerSystems.id, {
      onDelete: "set null",
    }),
    engineerId: text("engineer_id")
      .notNull()
      .references(() => engineers.id, { onDelete: "restrict" }),
    assignedBy: text("assigned_by"),
    assignmentType: text("assignment_type").notNull(),
    scheduledDate: text("scheduled_date"),
    startedAt: text("started_at"),
    completedAt: text("completed_at"),
    status: text("status").notNull().default("pending"),
    workDone: text("work_done"),
    difficulties: text("difficulties"),
    recommendations: text("recommendations"),
    submittedAt: text("submitted_at"),
    syncedAt: text("synced_at"),
    archiveTags: text("archive_tags").notNull().default("[]"),
    classificationMetadata: text("classification_metadata").notNull().default("{}"),
    archivingFreshnessAt: text("archiving_freshness_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_assignments_ticket_id").on(table.ticketId),
    index("idx_assignments_engineer_id").on(table.engineerId),
    index("idx_assignments_status").on(table.status),
    index("idx_assignments_scheduled_date").on(table.scheduledDate),
  ],
);

export const attachments = sqliteTable(
  "attachments",
  {
    id: text("id").primaryKey(),
    ticketId: text("ticket_id").references(() => tickets.id, { onDelete: "cascade" }),
    assignmentId: text("assignment_id").references(() => assignments.id, { onDelete: "cascade" }),
    attachableType: text("attachable_type"),
    attachableId: text("attachable_id"),
    fileUrl: text("file_url"),
    filePath: text("file_path"),
    fileType: text("file_type"),
    originalName: text("original_name"),
    fileSize: integer("file_size"),
    description: text("description"),
    uploadedBy: text("uploaded_by"),
    normalizedTags: text("normalized_tags").notNull().default("[]"),
    classificationMetadata: text("classification_metadata").notNull().default("{}"),
    contentSource: text("content_source").notNull().default("uploaded"),
    verificationState: text("verification_state").notNull().default("needs_review"),
    reviewState: text("review_state").notNull().default("pending"),
    confidenceLevel: text("confidence_level").notNull().default("medium"),
    confidenceScore: real("confidence_score").notNull().default(0.5),
    dedupeSignature: text("dedupe_signature"),
    duplicateOf: text("duplicate_of"),
    qualityScore: real("quality_score").notNull().default(0.5),
    freshnessScore: real("freshness_score").notNull().default(0.5),
    relatedResolutionType: text("related_resolution_type"),
    lastEnrichedAt: text("last_enriched_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    uploadedAt: text("uploaded_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_attachments_ticket_id").on(table.ticketId),
    index("idx_attachments_assignment_id").on(table.assignmentId),
    index("idx_attachments_dedupe_signature").on(table.dedupeSignature),
  ],
);

export const knowledgeFeedback = sqliteTable(
  "knowledge_feedback",
  {
    id: text("id").primaryKey(),
    knowledgeBaseId: text("knowledge_base_id")
      .notNull()
      .references(() => knowledgeBase.id, { onDelete: "cascade" }),
    ticketId: text("ticket_id").references(() => tickets.id, { onDelete: "set null" }),
    engineerId: text("engineer_id").references(() => engineers.id),
    userId: text("user_id"),
    rating: text("rating"),
    isHelpful: integer("is_helpful"),
    notes: text("notes"),
    contextSnapshot: text("context_snapshot").notNull().default("{}"),
    feedbackWeight: real("feedback_weight").notNull().default(1.0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [index("idx_knowledge_feedback_knowledge_base_id").on(table.knowledgeBaseId)],
);

export const notifications = sqliteTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    body: text("body"),
    type: text("type").notNull(),
    targetRole: text("target_role"),
    targetUserId: text("target_user_id"),
    relatedType: text("related_type"),
    relatedId: text("related_id"),
    createdBy: text("created_by"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_notifications_created_at").on(table.createdAt),
    index("idx_notifications_target_user_id").on(table.targetUserId),
  ],
);

export const notificationReads = sqliteTable(
  "notification_reads",
  {
    id: text("id").primaryKey(),
    notificationId: text("notification_id")
      .notNull()
      .references(() => notifications.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    readAt: text("read_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("idx_notification_reads_notification_user").on(table.notificationId, table.userId),
    index("idx_notification_reads_user_id").on(table.userId),
    index("idx_notification_reads_notification_id").on(table.notificationId),
  ],
);

export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey(),
  userId: text("user_id"),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  details: text("details").notNull().default("{}"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const errorIntelligenceEvents = sqliteTable(
  "error_intelligence_events",
  {
    id: text("id").primaryKey(),
    classification: text("classification").notNull(),
    severity: text("severity").notNull().default("medium"),
    source: text("source").notNull(),
    status: text("status").notNull().default("open"),
    message: text("message").notNull(),
    normalizedErrorSignature: text("normalized_error_signature").notNull(),
    details: text("details").notNull().default("{}"),
    actionHint: text("action_hint"),
    sourceRefId: text("source_ref_id"),
    customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
    customerSystemId: text("customer_system_id").references(() => customerSystems.id, {
      onDelete: "set null",
    }),
    ticketId: text("ticket_id").references(() => tickets.id, { onDelete: "set null" }),
    assignmentId: text("assignment_id").references(() => assignments.id, { onDelete: "set null" }),
    attachmentId: text("attachment_id").references(() => attachments.id, { onDelete: "set null" }),
    knowledgeBaseId: text("knowledge_base_id").references(() => knowledgeBase.id, {
      onDelete: "set null",
    }),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    errorCodeId: text("error_code_id").references(() => errorCodes.id, { onDelete: "set null" }),
    errorCodeText: text("error_code_text"),
    occurredAt: text("occurred_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    resolvedAt: text("resolved_at"),
    createdBy: text("created_by").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_error_intelligence_events_occurred_at").on(table.occurredAt),
    index("idx_error_intelligence_events_classification_occurred").on(
      table.classification,
      table.occurredAt,
    ),
    index("idx_error_intelligence_events_signature_system_occurred").on(
      table.customerSystemId,
      table.normalizedErrorSignature,
      table.occurredAt,
    ),
    index("idx_error_intelligence_events_product_error_occurred").on(
      table.productId,
      table.errorCodeText,
      table.occurredAt,
    ),
    index("idx_error_intelligence_events_ticket_signature_occurred").on(
      table.ticketId,
      table.normalizedErrorSignature,
      table.occurredAt,
    ),
  ],
);

export const errorIntelligenceAlerts = sqliteTable(
  "error_intelligence_alerts",
  {
    id: text("id").primaryKey(),
    ruleType: text("rule_type").notNull(),
    severity: text("severity").notNull().default("medium"),
    status: text("status").notNull().default("open"),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    dedupeKey: text("dedupe_key").notNull().unique(),
    triggerCount: integer("trigger_count").notNull().default(1),
    recommendationContext: text("recommendation_context").notNull().default("{}"),
    relatedEventId: text("related_event_id").references(() => errorIntelligenceEvents.id, {
      onDelete: "set null",
    }),
    relatedTicketId: text("related_ticket_id").references(() => tickets.id, {
      onDelete: "set null",
    }),
    relatedAssignmentId: text("related_assignment_id").references(() => assignments.id, {
      onDelete: "set null",
    }),
    relatedKnowledgeBaseId: text("related_knowledge_base_id").references(() => knowledgeBase.id, {
      onDelete: "set null",
    }),
    relatedCustomerId: text("related_customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    relatedCustomerSystemId: text("related_customer_system_id").references(
      () => customerSystems.id,
      { onDelete: "set null" },
    ),
    relatedProductId: text("related_product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    relatedErrorCodeText: text("related_error_code_text"),
    firstDetectedAt: text("first_detected_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    lastDetectedAt: text("last_detected_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    acknowledgedAt: text("acknowledged_at"),
    resolvedAt: text("resolved_at"),
    createdBy: text("created_by"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_error_intelligence_alerts_status_severity_detected").on(
      table.status,
      table.severity,
      table.lastDetectedAt,
    ),
    index("idx_error_intelligence_alerts_rule_detected").on(table.ruleType, table.lastDetectedAt),
  ],
);

export const systemOptions = sqliteTable(
  "system_options",
  {
    id: text("id").primaryKey(),
    group: text("group").notNull(),
    label: text("label").notNull(),
    value: text("value").notNull(),
    parentValue: text("parent_value"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active").notNull().default(1),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("idx_system_options_group_value").on(table.group, table.value),
    index("idx_system_options_group").on(table.group),
    index("idx_system_options_parent").on(table.parentValue),
  ],
);
