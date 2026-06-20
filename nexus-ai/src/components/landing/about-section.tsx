"use client";

import { CheckCircle2 } from "lucide-react";
import { ABOUT_PILLARS } from "@/lib/landing/content";
import { MotionSection, SectionHeader } from "@/components/landing/motion-section";

export function AboutSection() {
  return (
    <MotionSection
      id="sobre"
      className="relative py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Sobre a Plataforma"
          title="A arquitetura de IA que escala com o seu negócio"
          description="Athenas IA combina uma IA Mãe central com IAs Filhas especializadas, criando um ecossistema inteligente, seguro e em constante evolução."
        />

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ABOUT_PILLARS.map((pillar, index) => (
            <div
              key={pillar.title}
              className="landing-glass group rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <pillar.icon className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">{pillar.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>

        <div className="landing-glass mt-10 rounded-2xl p-6 sm:p-8">
          <h3 className="mb-4 text-xl font-semibold">
            Por que empresas líderes escolhem a Athenas IA
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              "Tecnologia de ponta com governança e segurança enterprise",
              "Implementação assistida por especialistas Paiva Tech Solutions",
              "Personalização total para cada segmento e operação",
              "ROI mensurável desde as primeiras semanas de uso",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </MotionSection>
  );
}
