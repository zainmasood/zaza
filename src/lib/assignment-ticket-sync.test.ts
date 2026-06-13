import { describe, expect, it } from "vitest";

import { mapAssignmentStatusToTicketStatus } from "@/lib/phase2/assignment-sync";

describe("mapAssignmentStatusToTicketStatus", () => {
  it("maps completed to field resolution pending closure", () => {
    expect(mapAssignmentStatusToTicketStatus("completed")).toBe("resolved_field");
  });

  it("maps cancelled to open", () => {
    expect(mapAssignmentStatusToTicketStatus("cancelled")).toBe("open");
  });

  it("maps pending to assigned_field", () => {
    expect(mapAssignmentStatusToTicketStatus("pending")).toBe("assigned_field");
  });
});
