"use client";

import { ArrowRight, X, Check } from "lucide-react";
import { COMPARISON_ROWS } from "@/lib/landing/content";
import { MotionSection, SectionHeader } from "@/components/landing/motion-section";

export function ComparisonSection() {
  return (
    <MotionSection className="relative bg-muted/30 py-20 sm:py-28">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Comparativo"
          title="Sem IA vs. Com Athenas IA"
          description="Veja o impacto real da inteligência artificial na performance do seu negócio."
        />

        <div className="landing-glass overflow-hidden rounded-2xl">
          <div className="grid grid-cols-3 border-b border-border/60 bg-muted/50 px-4 py-4 text-sm font-semibold sm:px-6">
            <div>Métrica</div>
            <div className="text-center text-muted-foreground">Sem IA</div>
            <div className="text-center text-primary">Com Athenas IA</div>
          </div>

          {COMPARISON_ROWS.map((row, index) => (
            <div
              key={row.metric}
              className={`grid grid-cols-3 items-center gap-2 px-4 py-4 text-sm sm:px-6 ${
                index < COMPARISON_ROWS.length - 1 ? "border-b border-border/40" : ""
              }`}
            >
              <div className="font-medium">{row.metric}</div>
              <div className="flex items-center justify-center gap-1.5 text-center text-muted-foreground">
                <X className="hidden h-3.5 w-3.5 shrink-0 text-destructive/70 sm:block" />
                <span className="text-xs sm:text-sm">{row.without}</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 text-center">
                <Check className="hidden h-3.5 w-3.5 shrink-0 text-primary sm:block" />
                <span className="text-xs font-medium text-foreground sm:text-sm">
                  {row.with}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <ArrowRight className="h-4 w-4 text-primary" />
          Empresas que adotam IA reportam retorno significativo nos primeiros 90 dias
        </div>
      </div>
    </MotionSection>
  );
}
