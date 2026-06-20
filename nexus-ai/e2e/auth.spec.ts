import { test, expect, login, E2E_USERS } from "./fixtures";

test.describe("Login e autenticação", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("positivo: owner autentica e acessa dashboard", async ({ page }) => {
    await login(page, E2E_USERS.owner.email, E2E_USERS.owner.password);
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("link", { name: "Dashboard" })).toBeVisible();
  });

  test("positivo: super admin autentica e acessa painel administrativo", async ({ page }) => {
    await login(page, E2E_USERS.superAdmin.email, E2E_USERS.superAdmin.password);
    await expect(page).toHaveURL(/\/admin/);
  });

  test("negativo: credenciais inválidas permanecem no login", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#email", E2E_USERS.owner.email);
    await page.fill("#password", "SenhaErrada123!");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator("#email")).toBeVisible();
  });

  test("negativo: usuário não autenticado é redirecionado ao login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});
