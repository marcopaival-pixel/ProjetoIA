import { chromium, type FullConfig } from "@playwright/test";
import fs from "fs";
import dotenv from "dotenv";
import { seedE2EDatabase, E2E_USERS } from "./seed";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function globalSetup(_config: FullConfig) {
  fs.mkdirSync("e2e/.auth", { recursive: true });
  await seedE2EDatabase();

  const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
  const browser = await chromium.launch();
  const page = await browser.newPage();

  for (const [role, user] of Object.entries(E2E_USERS)) {
    await page.goto(`${baseURL}/login`);
    await page.fill("#email", user.email);
    await page.fill("#password", user.password);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/(dashboard|admin)/, { timeout: 30000 });
    await page.context().storageState({ path: `e2e/.auth/${role}.json` });
    await page.context().clearCookies();
  }

  await browser.close();
}

export default globalSetup;
