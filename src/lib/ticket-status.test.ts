import { describe, expect, it } from "vitest";

import { normalizeTicketStatus, TICKET_STATUSES, ticketStatusLabels } from "./ticket-status";

describe("ticket-status", () => {
  it("normalizes legacy new to open", () => {
    expect(normalizeTicketStatus("new")).toBe("open");
  });

  it("preserves canonical statuses", () => {
    for (const status of TICKET_STATUSES) {
      expect(normalizeTicketStatus(status)).toBe(status);
    }
  });

  it("falls back unknown status to open", () => {
    expect(normalizeTicketStatus("invalid")).toBe("open");
  });

  it("has Arabic labels for all statuses", () => {
    for (const status of TICKET_STATUSES) {
      expect(ticketStatusLabels[status].length).toBeGreaterThan(0);
    }
  });
});
