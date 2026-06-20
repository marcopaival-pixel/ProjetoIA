"use client";

import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";

const CAPABILITIES = [
  "IAs especializadas por segmento",
  "Treinamento com seu conhecimento",
  "Aprendizado contínuo aprovado",
] as const;

export function LoginEcosystem() {
  return (
    <AuthBrandPanel
      eyebrow="Plataforma de inteligência artificial"
      headline="Sua IA, feita para o seu negócio"
      subhead="Crie, treine e opere assistentes especializados com o conhecimento da sua empresa."
      capabilities={CAPABILITIES}
    />
  );
}
