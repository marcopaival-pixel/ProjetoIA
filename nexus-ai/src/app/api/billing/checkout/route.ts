import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import Stripe from "stripe";
import { PLANS, PlanId } from "@/lib/billing/plans";
import { getOrgContext, isOrgWriteError } from "@/lib/org";
import { assertNotSensitiveAdminAction } from "@/lib/admin-access-policy";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "");

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
      assertNotSensitiveAdminAction(ctx, "BILLING");
    } catch (e) {
      if (isOrgWriteError(e)) {
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      throw e;
    }

    const { planId, billingCycle, organizationId } = await req.json();
    if (organizationId !== ctx.organizationId) {
      return NextResponse.json({ error: "Organização não autorizada." }, { status: 403 });
    }

    const plan = PLANS[planId as PlanId];
    if (!plan) return NextResponse.json({ error: "Plano inválido" }, { status: 400 });

    const priceId =
      billingCycle === "yearly" ? plan.stripePriceIdYearly : plan.stripePriceIdMonthly;

    if (!priceId) {
      return NextResponse.json({ error: "Preço não configurado para este plano." }, { status: 400 });
    }

    const org = await db.organization.findUnique({ where: { id: organizationId } });
    if (!org) return NextResponse.json({ error: "Organização não encontrada" }, { status: 404 });

    let subscription = await db.subscription.findUnique({ where: { organizationId } });
    let customerId = subscription?.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: session.user.email!,
        name: org.name,
        metadata: { organizationId },
      });
      customerId = customer.id;
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "subscription",
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings/billing?success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings/billing?cancelled=true`,
      metadata: { organizationId, planId },
      subscription_data: {
        metadata: { organizationId, planId },
      },
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    console.error("[CHECKOUT]", error);
    return NextResponse.json({ error: "Erro ao criar sessão de pagamento." }, { status: 500 });
  }
}
