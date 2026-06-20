import type { Metadata } from "next";
import { TermsPageContent } from "@/components/legal/terms-page";
import { TERMS_META } from "@/lib/legal/terms-content";

export const metadata: Metadata = {
  title: "Termos de Uso da Plataforma Athenas IA",
  description:
    "Termos de uso da Athenas IA — Paiva Tech Solutions. Regras de acesso, uso da inteligência artificial, responsabilidades e conformidade legal.",
  alternates: {
    canonical: "/termos",
  },
  openGraph: {
    title: "Termos de Uso | Athenas IA",
    description:
      "Conheça as regras que garantem segurança, transparência e o bom funcionamento da plataforma Athenas IA.",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Termos de Uso — Athenas IA",
  description: "Termos de uso da plataforma Athenas IA.",
  dateModified: "2026-06-15",
  version: TERMS_META.version,
  publisher: {
    "@type": "Organization",
    name: TERMS_META.company,
  },
};

export default function TermsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TermsPageContent />
    </>
  );
}
