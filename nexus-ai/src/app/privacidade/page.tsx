import type { Metadata } from "next";
import { PrivacyPageContent } from "@/components/legal/privacy-page";
import { PRIVACY_META } from "@/lib/legal/privacy-content";

export const metadata: Metadata = {
  title: "Política de Privacidade e Proteção de Dados",
  description:
    "Política de privacidade da Athenas IA — Paiva Tech Solutions. Transparência, segurança e conformidade com a LGPD.",
  alternates: {
    canonical: "/privacidade",
  },
  openGraph: {
    title: "Política de Privacidade | Athenas IA",
    description:
      "Seu direito à privacidade é prioridade. Conheça como tratamos seus dados com segurança e em conformidade com a LGPD.",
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
  name: "Política de Privacidade — Athenas IA",
  description:
    "Política de privacidade e proteção de dados da plataforma Athenas IA.",
  dateModified: "2026-06-15",
  version: PRIVACY_META.version,
  publisher: {
    "@type": "Organization",
    name: PRIVACY_META.company,
  },
};

export default function PrivacyPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PrivacyPageContent />
    </>
  );
}
