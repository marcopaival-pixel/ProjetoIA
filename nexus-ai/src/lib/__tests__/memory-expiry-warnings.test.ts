import { describe, expect, it } from "vitest";
import { parseMemoryMetadata, EXPIRY_WARNING_HOURS } from "@/lib/memory/expiry-warnings";

describe("memory expiry warnings", () => {
  it("parses metadata safely", () => {
    expect(parseMemoryMetadata(null)).toEqual({});
    expect(parseMemoryMetadata({ expiryWarningSentAt: "2026-01-01" }).expiryWarningSentAt).toBe(
      "2026-01-01"
    );
  });

  it("uses 24h warning window constant", () => {
    expect(EXPIRY_WARNING_HOURS).toBe(24);
  });
});
