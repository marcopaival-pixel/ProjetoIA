import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { LandingPage } from "@/components/landing/landing-page";

export const metadata: Metadata = {
  title: "Athenas IA — Inteligência Artificial para Empresas",
  description:
    "A Inteligência Artificial que trabalha para sua empresa 24 horas por dia. Atendimento inteligente, WhatsApp integrado, agendamentos e automações.",
  alternates: {
    canonical: "/",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Athenas IA",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "Plataforma premium de Inteligência Artificial empresarial com IA Mãe e IAs Filhas especializadas.",
  provider: {
    "@type": "Organization",
    name: "Paiva Tech Solutions",
    url: "https://paivatech.com.br",
  },
  offers: {
    "@type": "AggregateOffer",
    lowPrice: "497",
    highPrice: "997",
    priceCurrency: "BRL",
    offerCount: "3",
  },
};

export default async function HomePage() {
  const session = await getServerSession(authOptions);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPage isAuthenticated={!!session} />
    </>
  );
}
