import { test, expect, E2E_ORGS } from "./fixtures";

test.describe("Banner de cobrança no acesso administrativo", () => {
  test.use({ storageState: "e2e/.auth/superAdmin.json" });

  test("positivo: exibe aviso de cobrança indisponível durante impersonação", async ({ page }) => {
    await page.goto("/admin/admin-access");
    await page.getByTestId("admin-access-mode-view").click();
    await page.getByPlaceholder("Pesquisar cliente...").fill("Corpo Forte");
    await page.getByRole("button", { name: "Acessar Painel" }).first().click();

    await page.goto("/dashboard/settings/billing");
    await expect(page.getByTestId("admin-billing-block-banner")).toBeVisible();
    await expect(page.getByTestId("admin-billing-block-banner")).toContainText(
      "Cobrança indisponível no Acesso Administrativo"
    );
  });

  test("negativo: botões de upgrade ficam desabilitados no acesso administrativo", async ({ page }) => {
    await page.goto("/admin/admin-access");
    await page.getByTestId("admin-access-mode-view").click();
    await page.getByPlaceholder("Pesquisar cliente...").fill("Corpo Forte");
    await page.getByRole("button", { name: "Acessar Painel" }).first().click();

    await page.goto("/dashboard/settings/billing");
    await expect(page.getByTestId("billing-upgrade-button").first()).toBeDisabled();
  });

  test("negativo: checkout retorna 403 em sessão administrativa", async ({ page, request }) => {
    await page.goto("/admin/admin-access");
    await page.getByTestId("admin-access-mode-maintenance").click();
    await page.getByTestId("maintenance-reason").fill("Corrigir integração WhatsApp desconectada no cliente");
    await page.getByPlaceholder("Pesquisar cliente...").fill("Corpo Forte");
    await page.getByRole("button", { name: "Acessar Painel" }).first().click();

    const orgResponse = await request.get("/api/org/me");
    const orgData = await orgResponse.json();

    const checkout = await request.post("/api/billing/checkout", {
      data: {
        planId: "PROFESSIONAL",
        billingCycle: "monthly",
        organizationId: orgData.organizationId,
      },
    });

    expect(checkout.status()).toBe(403);
    await expect(page.getByTestId("admin-access-banner")).toContainText(E2E_ORGS.client);
  });
});
