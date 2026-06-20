import { test, expect } from "./fixtures";

test.describe("Seleção de avatar", () => {
  test.use({ storageState: "e2e/.auth/owner.json" });

  test("positivo: owner altera tipo de avatar e persiste", async ({ page, request }) => {
    await page.goto("/dashboard/settings");
    await page.getByTestId("avatar-type-select").selectOption("AVATAR_2D");
    await page.getByTestId("save-ai-identity").click();

    await expect(page.getByText("Identidade da IA atualizada!")).toBeVisible({ timeout: 10000 });

    const org = await request.get("/api/org/me");
    const data = await org.json();
    const active = data.childAIs.find((ai: { name: string }) => ai.name === "Athena Gym AI");
    expect(active?.avatarType).toBe("AVATAR_2D");
  });

  test("negativo: viewer não altera avatar", async ({ browser }) => {
    const context = await browser.newContext({ storageState: "e2e/.auth/viewer.json" });
    const page = await context.newPage();
    await page.goto("/dashboard/settings");
    await expect(page.getByTestId("avatar-type-select")).toBeDisabled();
    await context.close();
  });
});
