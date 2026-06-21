import { test, expect } from "./fixtures";

test.describe("Biblioteca de IAs Filhas", () => {
  test.use({ storageState: "e2e/.auth/owner.json" });

  test("positivo: cria IA Academy AI da biblioteca via wizard", async ({ page, request }) => {
    await page.goto("/dashboard/child-ai-library");
    await expect(page.getByTestId("trained-ai-library")).toBeVisible();

    const card = page.getByTestId("marketplace-template-academy");
    await card.getByRole("button", { name: "Usar modelo" }).click();

    await expect(page).toHaveURL(/\/dashboard\/child-ai-library\/create\/academy/);

    for (let i = 0; i < 6; i++) {
      await page.getByRole("button", { name: "Próximo", exact: true }).click();
    }

    await page.getByTestId("generate-child-ai").click();
    await expect(page).toHaveURL(/\/dashboard\/children-ai/, { timeout: 20000 });

    const org = await request.get("/api/org/me");
    const data = await org.json();
    expect(
      data.childAIs.some((ai: { name: string }) =>
        ai.name.toLowerCase().includes("academy") || ai.name.toLowerCase().includes("assistant")
      )
    ).toBeTruthy();
  });

  test("negativo: não cria IA com nome duplicado", async ({ page }) => {
    await page.goto("/dashboard/child-ai-library/create/academy");

    const nameInput = page.locator('input[type="text"]').first();
    await nameInput.fill("Academy AI");

    await page.getByRole("button", { name: "Próximo", exact: true }).click();
    await page.getByRole("button", { name: "Próximo", exact: true }).click();
    await page.getByRole("button", { name: "Próximo", exact: true }).click();
    await page.getByRole("button", { name: "Próximo", exact: true }).click();
    await page.getByRole("button", { name: "Próximo", exact: true }).click();
    await page.getByRole("button", { name: "Próximo", exact: true }).click();

    await page.getByTestId("generate-child-ai").click();

    const toast = page.locator("[data-sonner-toast]");
    await expect(toast).toBeVisible({ timeout: 10000 });
  });
});
