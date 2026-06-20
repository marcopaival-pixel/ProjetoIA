import { test, expect } from "./fixtures";

test.describe("Controle de permissões", () => {
  test.describe("viewer", () => {
    test.use({ storageState: "e2e/.auth/viewer.json" });

    test("negativo: viewer não pode salvar identidade da IA", async ({ page }) => {
      await page.goto("/dashboard/settings");
      await expect(page.getByText("Você tem permissão somente leitura para esta seção.")).toBeVisible();
      await expect(page.getByTestId("save-ai-identity")).toHaveCount(0);
    });

    test("negativo: API bloqueia criação de IA para viewer", async ({ page, request }) => {
      const response = await request.post("/api/child-ai", {
        data: {
          name: "IA Proibida",
          systemPrompt: "Teste",
          segment: "Teste",
        },
      });
      expect(response.status()).toBe(403);
    });
  });

  test.describe("owner", () => {
    test.use({ storageState: "e2e/.auth/owner.json" });

    test("positivo: owner visualiza botão de salvar identidade", async ({ page }) => {
      await page.goto("/dashboard/settings");
      await expect(page.getByTestId("save-ai-identity")).toBeVisible();
    });

    test("positivo: owner consegue criar IA via API", async ({ request }) => {
      const response = await request.post("/api/child-ai", {
        data: {
          name: `IA Permissao ${Date.now()}`,
          systemPrompt: "Assistente de teste de permissões",
          segment: "Testes",
        },
      });
      expect(response.status()).toBe(201);
    });
  });
});
