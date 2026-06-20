"use client";

import { FAQ_ITEMS } from "@/lib/landing/content";
import { MotionSection, SectionHeader } from "@/components/landing/motion-section";
import { LandingAccordion } from "@/components/landing/landing-accordion";

export function FaqSection() {
  return (
    <MotionSection
      id="faq"
      className="relative bg-muted/30 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="FAQ"
          title="Perguntas frequentes"
          description="Tire suas dúvidas sobre a plataforma, implantação e personalização."
        />

        <div className="landing-glass rounded-2xl px-6">
          <LandingAccordion items={FAQ_ITEMS} />
        </div>
      </div>
    </MotionSection>
  );
}
