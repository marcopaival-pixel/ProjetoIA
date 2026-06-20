import { describe, expect, it } from "vitest";
import {
  DESKTOP_CHILD_AI_CHOICE_THRESHOLD,
  resolveDesktopChildAISelection,
  type DesktopChildAIAccess,
} from "@/lib/desktop/child-ai-access";

function mockAccess(count: number, canDownload = true): DesktopChildAIAccess {
  const eligibleChildAIs = Array.from({ length: count }, (_, i) => ({
    id: `child-${i + 1}`,
    name: `IA ${i + 1}`,
    slug: `ia-${i + 1}`,
    primaryColor: "#6366f1",
    accentColor: "#818cf8",
    avatarType: "SPHERE",
    avatarConfig: null,
  }));
  return {
    eligibleChildAIs,
    plan: "STARTER",
    planLimit: 1,
    subscriptionState: "ACTIVE",
    canDownload,
    canChooseChildAI: count > DESKTOP_CHILD_AI_CHOICE_THRESHOLD,
    blockReason: canDownload ? null : "Assinatura suspensa.",
  };
}

describe("desktop child ai access", () => {
  it("auto-selects when only one eligible IA", () => {
    const result = resolveDesktopChildAISelection({ access: mockAccess(1) });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.childAIId).toBe("child-1");
  });

  it("auto-selects when two eligible IAs (no choice yet)", () => {
    const result = resolveDesktopChildAISelection({ access: mockAccess(2) });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.childAIId).toBe("child-1");
  });

  it("requires selection when more than two eligible IAs", () => {
    const result = resolveDesktopChildAISelection({ access: mockAccess(3) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("SELECTION_REQUIRED");
  });

  it("accepts requested eligible IA", () => {
    const result = resolveDesktopChildAISelection({
      access: mockAccess(3),
      requestedChildAIId: "child-2",
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.childAIId).toBe("child-2");
  });

  it("blocks when subscription invalid", () => {
    const result = resolveDesktopChildAISelection({ access: mockAccess(1, false) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("BLOCKED");
  });
});
