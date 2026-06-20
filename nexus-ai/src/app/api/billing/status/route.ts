import { NextResponse } from "next/server";
import { getOrgContext } from "@/lib/org";
import { getSubscriptionAccessState } from "@/lib/billing/subscription-access";
import { db } from "@/lib/db";

export async function GET() {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const subscription = await db.subscription.findUnique({
    where: { organizationId: ctx.organizationId },
    select: { status: true, plan: true, currentPeriodEnd: true },
  });

  const accessState = await getSubscriptionAccessState(ctx.organizationId);

  return NextResponse.json({
    accessState,
    subscription: subscription ?? null,
    organizationPlan: ctx.subscriptionState,
    isBlocked: accessState === "PAST_DUE" || accessState === "CANCELLED",
  });
}
