"use client";

import { ArrowRight, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MotionSection } from "@/components/landing/motion-section";

export function CtaSection() {
  return (
    <MotionSection id="contato" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="landing-cta relative overflow-hidden rounded-3xl px-6 py-16 text-center sm:px-12 sm:py-20">
          <div className="landing-cta-glow pointer-events-none absolute inset-0" />

          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Pronto para transformar sua empresa com{" "}
              <span className="athenas-gradient-text">Inteligência Artificial</span>?
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Agende uma demonstração personalizada e descubra como a Athenas IA
              pode elevar a performance do seu negócio.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 px-8 text-base shadow-lg shadow-primary/25">
                <a href="mailto:contato@paivatech.com.br?subject=Demonstração Athenas IA">
                  Agendar Demonstração
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-8 text-base">
                <a href="https://wa.me/5500000000000" target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="mr-2 h-4 w-4" />
                  Falar com Especialista
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </MotionSection>
  );
}
