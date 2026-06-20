import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/billing/plans";

function assertE2EEnabled() {
  if (process.env.E2E_ENABLED !== "true") {
    throw new Error("E2E_DISABLED");
  }
  const secret = process.env.E2E_SECRET ?? "e2e-local-secret";
  return secret;
}

export async function POST(req: NextRequest) {
  try {
    const expectedSecret = assertE2EEnabled();
    const provided = req.headers.get("x-e2e-secret");
    if (provided !== expectedSecret) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { email, status } = await req.json();
    if (!email || !["ACTIVE", "PAST_DUE", "CANCELLED"].includes(status)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const membership = await db.organizationMember.findFirst({
      where: { userId: user.id },
    });
    if (!membership) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 });
    }

    await db.subscription.upsert({
      where: { organizationId: membership.organizationId },
      create: {
        organizationId: membership.organizationId,
        plan: "STARTER",
        status,
        limits: PLANS.STARTER.limits as object,
      },
      update: { status },
    });

    return NextResponse.json({ success: true, organizationId: membership.organizationId, status });
  } catch (error) {
    if (error instanceof Error && error.message === "E2E_DISABLED") {
      return NextResponse.json({ error: "E2E not enabled" }, { status: 404 });
    }
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
