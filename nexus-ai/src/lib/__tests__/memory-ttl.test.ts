import { describe, expect, it } from "vitest";
import {
  expiresInDaysOptionFromDate,
  formatRemainingTtl,
  resolveExpiresAtFromDays,
} from "@/lib/memory/ttl";

describe("memory ttl helpers", () => {
  it("resolveExpiresAtFromDays returns null for zero or negative", () => {
    expect(resolveExpiresAtFromDays(0)).toBeNull();
    expect(resolveExpiresAtFromDays(-1)).toBeNull();
    expect(resolveExpiresAtFromDays(null)).toBeNull();
  });

  it("resolveExpiresAtFromDays creates future date", () => {
    const result = resolveExpiresAtFromDays(7);
    expect(result).toBeInstanceOf(Date);
    expect(result!.getTime()).toBeGreaterThan(Date.now());
  });

  it("expiresInDaysOptionFromDate maps remaining time to dropdown options", () => {
    expect(expiresInDaysOptionFromDate(null)).toBe("0");

    const inThreeDays = new Date(Date.now() + 3 * 86400000).toISOString();
    expect(expiresInDaysOptionFromDate(inThreeDays)).toBe("7");

    const inTwentyDays = new Date(Date.now() + 20 * 86400000).toISOString();
    expect(expiresInDaysOptionFromDate(inTwentyDays)).toBe("30");
  });

  it("formatRemainingTtl describes expiry state", () => {
    expect(formatRemainingTtl(null)).toBeNull();
    expect(formatRemainingTtl(new Date(Date.now() - 86400000))).toBe("Expirada");
    expect(formatRemainingTtl(new Date(Date.now() + 2 * 86400000))).toBe("2 dias restantes");
  });
});
