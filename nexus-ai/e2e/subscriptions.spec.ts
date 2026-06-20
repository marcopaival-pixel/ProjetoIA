import { test, expect, simulateBillingStatus, E2E_USERS } from "./fixtures";

test.describe("Assinaturas e reativação", () => {
  test.use({ storageState: "e2e/.auth/owner.json" });

  test("positivo: status ACTIVE permite operações de escrita", async ({ request }) => {
    await simulateBillingStatus(request, E2E_USERS.owner.email, "ACTIVE");
    const status = await request.get("/api/billing/status");
    expect(status.ok()).toBeTruthy();
    const body = await status.json();
    expect(body.accessState).toBe("ACTIVE");
    expect(body.isBlocked).toBe(false);
  });

  test("negativo: status PAST_DUE marca conta como bloqueada", async ({ request }) => {
    await simulateBillingStatus(request, E2E_USERS.owner.email, "PAST_DUE");
    const status = await request.get("/api/billing/status");
    const body = await status.json();
    expect(body.accessState).toBe("PAST_DUE");
    expect(body.isBlocked).toBe(true);
  });

  test("positivo: reativação para ACTIVE libera conta novamente", async ({ request }) => {
    await simulateBillingStatus(request, E2E_USERS.owner.email, "PAST_DUE");
    await simulateBillingStatus(request, E2E_USERS.owner.email, "ACTIVE");

    const status = await request.get("/api/billing/status");
    const body = await status.json();
    expect(body.accessState).toBe("ACTIVE");
    expect(body.isBlocked).toBe(false);
  });

  test("negativo: endpoint e2e de billing recusa secret inválido", async ({ request }) => {
    const response = await request.post("/api/e2e/billing/simulate", {
      headers: { "x-e2e-secret": "invalid" },
      data: { email: E2E_USERS.owner.email, status: "ACTIVE" },
    });
    expect(response.status()).toBe(403);
  });
});
