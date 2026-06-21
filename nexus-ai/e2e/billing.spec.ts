import { test, expect, E2E_ORGS, hideAssistantWidget } from "./fixtures";

test.describe("Banner de cobrança no acesso administrativo", () => {
  test.use({ storageState: "e2e/.auth/superAdmin.json" });

  test("positivo: exibe aviso de cobrança indisponível durante impersonação", async ({ page }) => {
    await page.goto("/admin/admin-access");
    await hideAssistantWidget(page);
    await expect(page.getByText("Carregando clientes...")).toBeHidden();
    await page.getByTestId("admin-access-mode-view").click();
    await page.getByPlaceholder("Pesquisar cliente...").fill("Corpo Forte");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await page.getByRole("button", { name: "Acessar Painel" }).first().click({ force: true });

    await page.waitForURL(/\/dashboard/);
    await page.goto("/dashboard/settings/billing");
    await expect(page.getByTestId("admin-billing-block-banner")).toBeVisible();
    await expect(page.getByTestId("admin-billing-block-banner")).toContainText(
      "Cobrança indisponível no Acesso Administrativo"
    );
  });

  test("negativo: botões de upgrade ficam desabilitados no acesso administrativo", async ({ page }) => {
    await page.goto("/admin/admin-access");
    await hideAssistantWidget(page);
    await expect(page.getByText("Carregando clientes...")).toBeHidden();
    await page.getByTestId("admin-access-mode-view").click();
    await page.getByPlaceholder("Pesquisar cliente...").fill("Corpo Forte");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await page.getByRole("button", { name: "Acessar Painel" }).first().click({ force: true });

    await page.waitForURL(/\/dashboard/);
    await page.goto("/dashboard/settings/billing");
    await expect(page.getByTestId("billing-upgrade-button").first()).toBeDisabled();
  });

  test("negativo: checkout retorna 403 em sessão administrativa", async ({ page }) => {
    await page.goto("/admin/admin-access");
    await hideAssistantWidget(page);
    await expect(page.getByText("Carregando clientes...")).toBeHidden();
    await page.getByTestId("admin-access-mode-maintenance").click();
    await page.getByTestId("maintenance-reason").fill("Corrigir integração WhatsApp desconectada no cliente");
    await page.getByPlaceholder("Pesquisar cliente...").fill("Corpo Forte");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await page.getByRole("button", { name: "Acessar Painel" }).first().click({ force: true });

    await page.waitForURL(/\/dashboard/);

    const orgData = await page.evaluate(async () => {
      const res = await fetch("/api/org/me");
      return res.json();
    });

    const checkoutStatus = await page.evaluate(async (orgId) => {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: "PROFESSIONAL",
          billingCycle: "monthly",
          organizationId: orgId,
        }),
      });
      return res.status;
    }, orgData.organizationId);

    expect(checkoutStatus).toBe(403);
    await expect(page.getByTestId("admin-access-banner")).toContainText(E2E_ORGS.client);
  });
});
