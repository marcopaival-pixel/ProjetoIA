import { test, expect, simulateBillingStatus, E2E_USERS } from "./fixtures";

test.describe("Bloqueio por inadimplência", () => {
  test.describe("conta inadimplente", () => {
    test.use({ storageState: "e2e/.auth/delinquent.json" });

    test("positivo: exibe banner de inadimplência", async ({ page }) => {
      await page.goto("/dashboard");
      await expect(page.getByTestId("delinquency-banner")).toBeVisible();
      await expect(page.getByTestId("delinquency-banner")).toContainText("inadimplência");
    });

    test("negativo: API bloqueia criação de IA Filha", async ({ request }) => {
      const response = await request.post("/api/child-ai", {
        data: {
          name: "IA Bloqueada",
          systemPrompt: "Não deve ser criada",
          segment: "Teste",
        },
      });
      expect(response.status()).toBe(403);
      const body = await response.json();
      expect(body.error).toMatch(/inadimplência/i);
    });
  });

  test.describe("reativação", () => {
    test.use({ storageState: "e2e/.auth/owner.json" });

    test("positivo: reativação remove bloqueio após regularização simulada", async ({
      page,
      request,
    }) => {
      await simulateBillingStatus(request, E2E_USERS.owner.email, "PAST_DUE");
      await page.goto("/dashboard");
      await expect(page.getByTestId("delinquency-banner")).toBeVisible();

      await simulateBillingStatus(request, E2E_USERS.owner.email, "ACTIVE");
      await page.reload();
      await expect(page.getByTestId("delinquency-banner")).toHaveCount(0);

      const response = await request.post("/api/child-ai", {
        data: {
          name: `IA Reativada ${Date.now()}`,
          systemPrompt: "Assistente após pagamento",
          segment: "Teste",
        },
      });
      expect(response.status()).toBe(201);
    });

    test("negativo: inadimplência simulada bloqueia escrita novamente", async ({ page, request }) => {
      await simulateBillingStatus(request, E2E_USERS.owner.email, "PAST_DUE");
      await page.goto("/dashboard");
      await expect(page.getByTestId("delinquency-banner")).toBeVisible();

      const response = await request.post("/api/marketplace/install", {
        data: { templateId: "academy" },
      });
      expect(response.status()).toBe(403);

      // Limpar o estado do banco para não vazar para outros arquivos de teste
      await simulateBillingStatus(request, E2E_USERS.owner.email, "ACTIVE");
    });
  });
});
