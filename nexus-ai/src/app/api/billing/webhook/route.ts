import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import Stripe from "stripe";
import { PLANS, PlanId } from "@/lib/billing/plans";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "");

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature") ?? "";

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET ?? "");
  } catch (err) {
    console.error("[STRIPE WEBHOOK] Invalid signature", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const organizationId = session.metadata?.organizationId;
        const planId = session.metadata?.planId as PlanId;
        if (!organizationId || !planId) break;

        const plan = PLANS[planId];
        const subId = session.subscription as string;
        const stripeSubscription = await stripe.subscriptions.retrieve(subId) as any;

        await db.subscription.upsert({
          where: { organizationId },
          create: {
            organizationId,
            plan: planId,
            status: "ACTIVE",
            stripeCustomerId: session.customer as string,
            stripeSubscriptionId: subId,
            currentPeriodStart: new Date((stripeSubscription.current_period_start ?? 0) * 1000),
            currentPeriodEnd: new Date((stripeSubscription.current_period_end ?? 0) * 1000),
            limits: plan.limits as any,
          },
          update: {
            plan: planId,
            status: "ACTIVE",
            stripeSubscriptionId: subId,
            currentPeriodStart: new Date((stripeSubscription.current_period_start ?? 0) * 1000),
            currentPeriodEnd: new Date((stripeSubscription.current_period_end ?? 0) * 1000),
            limits: plan.limits as any,
          },
        });

        await db.organization.update({ where: { id: organizationId }, data: { plan: planId } });
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as any;
        const subId = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id;
        if (subId) {
          await db.subscription.updateMany({ where: { stripeSubscriptionId: subId }, data: { status: "PAST_DUE" } });
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as any;
        const subId = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id;
        if (subId) {
          await db.subscription.updateMany({ where: { stripeSubscriptionId: subId }, data: { status: "ACTIVE" } });
        }
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await db.subscription.updateMany({ where: { stripeSubscriptionId: sub.id }, data: { status: "CANCELLED" } });
        const orgId = sub.metadata?.organizationId;
        if (orgId) {
          await db.organization.update({ where: { id: orgId }, data: { plan: "STARTER" } });
        }
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object as any;
        const planId = sub.metadata?.planId as PlanId;
        if (planId) {
          const plan = PLANS[planId];
          await db.subscription.updateMany({
            where: { stripeSubscriptionId: sub.id },
            data: {
              plan: planId,
              status: "ACTIVE",
              cancelAtPeriodEnd: sub.cancel_at_period_end ?? false,
              currentPeriodEnd: new Date((sub.current_period_end ?? 0) * 1000),
              limits: plan.limits as any,
            },
          });
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[STRIPE WEBHOOK]", error);
    return NextResponse.json({ error: "Webhook handler error" }, { status: 500 });
  }
}
