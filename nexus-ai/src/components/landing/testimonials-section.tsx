"use client";

import { Star, Quote } from "lucide-react";
import { TESTIMONIALS } from "@/lib/landing/content";
import { MotionSection, SectionHeader } from "@/components/landing/motion-section";

export function TestimonialsSection() {
  return (
    <MotionSection className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Depoimentos"
          title="O que nossos clientes dizem"
          description="Empresas de diversos segmentos já transformaram suas operações com a Athenas IA."
        />

        <div className="grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((testimonial) => (
            <blockquote
              key={testimonial.name}
              className="landing-glass flex flex-col rounded-2xl p-6 transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
            >
              <Quote className="mb-4 h-8 w-8 text-primary/40" />
              <p className="mb-6 flex-1 text-sm leading-relaxed text-muted-foreground">
                &ldquo;{testimonial.content}&rdquo;
              </p>
              <div className="flex items-center gap-1 mb-3">
                {Array.from({ length: testimonial.rating }).map((_, i) => (
                  <Star
                    key={i}
                    className="h-4 w-4 fill-amber-400 text-amber-400"
                  />
                ))}
              </div>
              <footer>
                <p className="font-semibold">{testimonial.name}</p>
                <p className="text-xs text-muted-foreground">{testimonial.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </MotionSection>
  );
}
