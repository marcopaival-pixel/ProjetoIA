import { describe, expect, it } from "vitest";
import { formatExpiryWarningMessage } from "@/lib/notifications/expiry-delivery";

describe("expiry notification delivery", () => {
  it("formats email and whatsapp messages", () => {
    const message = formatExpiryWarningMessage(
      {
        id: "mem_1",
        title: "Elevador em manutenção",
        content: "Bloco A indisponível até sexta.",
        category: "Operacional",
        expiresAt: new Date("2026-06-17T12:00:00.000Z"),
        childAIId: null,
      },
      "Condomínio Solar",
      "Portaria IA"
    );

    expect(message.subject).toContain("Elevador em manutenção");
    expect(message.text).toContain("Condomínio Solar");
    expect(message.text).toContain("Portaria IA");
    expect(message.text).toContain("/dashboard/memory?highlight=mem_1");
    expect(message.whatsApp).toContain("mem_1");
  });
});
