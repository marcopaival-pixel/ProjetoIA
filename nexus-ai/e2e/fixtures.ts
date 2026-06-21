import { test as base, expect } from "@playwright/test";
import { E2E_ORGS, E2E_USERS } from "./seed";

export const E2E_SECRET = process.env.E2E_SECRET ?? "e2e-local-secret";

export const test = base.extend({
  page: async ({ page }, use) => {
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        console.log(`[browser:${msg.type()}]`, msg.text());
      }
    });
    await use(page);
  },
});

export { expect };

export async function login(page: import("@playwright/test").Page, email: string, password: string) {
  await page.goto("/login");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');
}

export async function simulateBillingStatus(
  request: import("@playwright/test").APIRequestContext,
  email: string,
  status: "ACTIVE" | "PAST_DUE" | "CANCELLED"
) {
  const response = await request.post("/api/e2e/billing/simulate", {
    headers: { "x-e2e-secret": E2E_SECRET },
    data: { email, status },
  });
  expect(response.ok()).toBeTruthy();
}

export async function hideAssistantWidget(page: import("@playwright/test").Page) {
  try {
    await page.waitForSelector(".fixed.bottom-6.right-6", { timeout: 3000 });
  } catch {}
  await page.evaluate(() => {
    const selectors = [
      ".fixed.bottom-6.right-6",
      ".fixed.bottom-4.right-4",
      '[data-testid="voice-assistant-widget"]'
    ];
    for (const sel of selectors) {
      const elements = document.querySelectorAll(sel);
      elements.forEach((el) => {
        (el as HTMLElement).style.display = "none";
      });
    }
  });
}

export { E2E_USERS, E2E_ORGS };
