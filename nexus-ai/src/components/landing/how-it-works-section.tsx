"use client";

import { STEPS } from "@/lib/landing/content";
import { MotionSection, SectionHeader } from "@/components/landing/motion-section";

export function HowItWorksSection() {
  return (
    <MotionSection
      id="como-funciona"
      className="relative bg-muted/30 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Como Funciona"
          title="Da estratégia à operação em 4 etapas"
          description="Um processo estruturado e assistido para garantir implantação rápida, segura e com resultados mensuráveis."
        />

        <div className="relative">
          <div
            className="absolute left-6 top-0 hidden h-full w-px bg-gradient-to-b from-primary/60 via-primary/20 to-transparent lg:left-1/2 lg:block lg:-translate-x-1/2"
            aria-hidden
          />

          <div className="space-y-8 lg:space-y-12">
            {STEPS.map((step, index) => (
              <div
                key={step.step}
                className={`relative flex flex-col gap-6 lg:flex-row lg:items-center ${
                  index % 2 === 1 ? "lg:flex-row-reverse" : ""
                }`}
              >
                <div className="hidden lg:block lg:w-1/2" />

                <div
                  className="absolute left-6 z-10 hidden h-3 w-3 -translate-x-1/2 rounded-full bg-primary shadow-lg shadow-primary/50 lg:left-1/2 lg:block"
                  aria-hidden
                />

                <div className={`lg:w-1/2 ${index % 2 === 0 ? "lg:pr-16" : "lg:pl-16"}`}>
                  <div className="landing-glass rounded-2xl p-6 sm:p-8">
                    <span className="mb-3 inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                      Etapa {step.step}
                    </span>
                    <h3 className="mb-2 text-xl font-semibold">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 space-y-4 lg:hidden">
            {STEPS.map((step) => (
              <div key={step.step} className="landing-glass rounded-2xl p-5">
                <span className="mb-2 inline-block text-xs font-bold text-primary">
                  Etapa {step.step}
                </span>
                <h3 className="mb-1 font-semibold">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MotionSection>
  );
}
