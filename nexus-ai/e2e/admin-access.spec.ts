import { test, expect, E2E_ORGS } from "./fixtures";

test.describe("Acesso administrativo do Super Admin", () => {
  test.use({ storageState: "e2e/.auth/superAdmin.json" });

  test("positivo: inicia visualização como cliente com banner e auditoria", async ({ page }) => {
    await page.goto("/admin/admin-access");
    await page.getByTestId("admin-access-mode-view").click();
    await page.getByPlaceholder("Pesquisar cliente...").fill("Corpo Forte");
    await page.getByRole("button", { name: "Acessar Painel" }).first().click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId("admin-access-banner")).toBeVisible();
    await expect(page.getByTestId("admin-access-banner")).toContainText(E2E_ORGS.client);
  });

  test("positivo: encerra acesso administrativo e retorna ao módulo", async ({ page }) => {
    await page.goto("/admin/admin-access");
    await page.getByTestId("admin-access-mode-view").click();
    await page.getByPlaceholder("Pesquisar cliente...").fill("Corpo Forte");
    await page.getByRole("button", { name: "Acessar Painel" }).first().click();
    await expect(page.getByTestId("admin-access-banner")).toBeVisible();

    await page.getByRole("button", { name: "Encerrar Acesso" }).click();
    await expect(page).toHaveURL(/\/admin\/admin-access/);
  });

  test("negativo: super admin sem sessão administrativa não acessa dashboard", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/admin\/admin-access/);
  });

  test("negativo: modo manutenção exige motivo mínimo", async ({ page }) => {
    await page.goto("/admin/admin-access");
    await page.getByTestId("admin-access-mode-maintenance").click();
    await page.getByPlaceholder("Pesquisar cliente...").fill("Corpo Forte");
    await page.getByRole("button", { name: "Acessar Painel" }).first().click();
    await expect(page.getByText("Informe o motivo da manutenção (mínimo 10 caracteres)")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/admin-access/);
  });
});
