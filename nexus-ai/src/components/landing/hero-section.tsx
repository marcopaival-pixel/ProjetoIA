"use client";

import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AiOrbVisual } from "@/components/landing/ai-orb-visual";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-28 pb-20 sm:pt-32 sm:pb-28 lg:pt-36 lg:pb-32">
      <div className="landing-hero-glow pointer-events-none absolute inset-0" />
      <div className="landing-grid pointer-events-none absolute inset-0 opacity-30" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <Badge
            variant="outline"
            className="mb-6 border-primary/30 bg-primary/5 px-4 py-1.5 text-primary"
          >
            <Sparkles className="mr-2 h-3.5 w-3.5" />
            Inteligência Artificial Empresarial Premium
          </Badge>

          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            A Inteligência Artificial que{" "}
            <span className="athenas-gradient-text">trabalha para sua empresa</span>{" "}
            24 horas por dia
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Athenas IA automatiza atendimento, vendas e operações com IAs
            especializadas treinadas para o seu negócio. Mais produtividade,
            mais conversões e uma experiência premium para seus clientes.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg" className="h-12 px-8 text-base shadow-lg shadow-primary/25">
              <a href="#contato">
                Solicitar Demonstração
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-12 px-8 text-base">
              <a href="#planos">Conhecer Planos</a>
            </Button>
          </div>

          <div className="mt-10 flex flex-wrap gap-6 text-sm text-muted-foreground">
            <div>
              <p className="text-2xl font-bold text-foreground">24/7</p>
              <p>Atendimento contínuo</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">+70%</p>
              <p>Ganho de produtividade</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">14 dias</p>
              <p>Implantação média</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <AiOrbVisual />
        </motion.div>
      </div>
    </section>
  );
}
