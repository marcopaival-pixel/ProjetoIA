import type { Metadata } from "next";
import Script from "next/script";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { Providers } from "@/components/providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Athenas IA | Paiva Tech Solutions",
    template: "%s | Athenas IA",
  },
  description:
    "Plataforma premium de Inteligência Artificial empresarial. Automatize atendimento, vendas e operações com IAs especializadas 24/7.",
  keywords: [
    "inteligência artificial",
    "IA empresarial",
    "Athenas IA",
    "Paiva Tech Solutions",
    "automação",
    "WhatsApp IA",
    "chatbot empresarial",
  ],
  authors: [{ name: "Paiva Tech Solutions" }],
  openGraph: {
    title: "Athenas IA — Inteligência Artificial para Empresas",
    description:
      "A IA que trabalha para sua empresa 24 horas por dia. Atendimento, agendamentos e automações inteligentes.",
    type: "website",
    locale: "pt_BR",
    siteName: "Athenas IA",
  },
  twitter: {
    card: "summary_large_image",
    title: "Athenas IA | Paiva Tech Solutions",
    description:
      "Transforme sua empresa com Inteligência Artificial premium.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={inter.className}>
        <Script
          id="athenas-theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("athenas-theme")||"dark";var r=t==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;document.documentElement.classList.toggle("dark",r==="dark")}catch(e){document.documentElement.classList.add("dark")}})();`,
          }}
        />
        <Providers>
          {children}
          
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "hsl(224 71.4% 4.1%)",
                color: "hsl(210 20% 98%)",
                border: "1px solid hsl(215 27.9% 16.9%)",
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
