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

export { E2E_USERS, E2E_ORGS };
