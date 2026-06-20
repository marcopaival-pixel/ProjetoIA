"use client";

import { Check, Star } from "lucide-react";
import { PLANS } from "@/lib/landing/content";
import { MotionSection, SectionHeader } from "@/components/landing/motion-section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function PricingSection() {
  return (
    <MotionSection
      id="planos"
      className="relative py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Planos e Preços"
          title="Escolha o plano ideal para sua empresa"
          description="Planos flexíveis com recursos escaláveis. Comece pequeno e evolua conforme sua operação cresce."
        />

        <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
          {PLANS.map((plan) => (
            <article
              key={plan.id}
              className={cn(
                "relative flex flex-col rounded-2xl border p-6 sm:p-8 transition-all duration-300",
                plan.popular
                  ? "landing-glass-popular scale-[1.02] border-primary/50 shadow-2xl shadow-primary/10"
                  : "landing-glass hover:border-primary/30"
              )}
            >
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary px-4 py-1 shadow-lg">
                  <Star className="mr-1 h-3 w-3 fill-current" />
                  Mais vendido
                </Badge>
              )}

              <div className="mb-6">
                <h3 className="text-xl font-bold">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight">{plan.price}</span>
                  {plan.period && (
                    <span className="text-muted-foreground">{plan.period}</span>
                  )}
                </div>
              </div>

              <ul className="mb-8 flex-1 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="text-muted-foreground">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                asChild
                variant={plan.popular ? "default" : "outline"}
                className={cn("w-full", plan.popular && "shadow-lg shadow-primary/25")}
              >
                <a href="#contato">{plan.cta}</a>
              </Button>
            </article>
          ))}
        </div>
      </div>
    </MotionSection>
  );
}
