"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  FileText,
  History,
  Mail,
  Phone,
  Scale,
} from "lucide-react";
import { Navbar } from "@/components/landing/navbar";
import { Footer } from "@/components/landing/footer";
import { ReadingProgressBar } from "@/components/legal/reading-progress-bar";
import { TermsSearch } from "@/components/legal/terms-search";
import { TermsSidebar } from "@/components/legal/terms-sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  TERMS_META,
  SUMMARY_CARDS,
  TERMS_SECTIONS,
  PLATFORM_FEATURES,
  PROHIBITED_CONDUCT,
  AI_PRINCIPLES,
  SUBSCRIPTION_PLANS,
  UPDATE_TIMELINE,
  estimateReadingTimeMinutes,
  type TermsSection,
} from "@/lib/legal/terms-content";

function sectionMatchesQuery(section: TermsSection, query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  const haystack = [
    section.title,
    ...section.content,
    ...(section.list ?? []),
    ...(section.subsections?.flatMap((s) => [s.title, ...s.items]) ?? []),
    ...(section.accordion?.flatMap((a) => [a.title, ...a.content]) ?? []),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

function TermsAccordion({
  items,
  highlight,
}: {
  items: { title: string; content: string[] }[];
  highlight?: string;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const highlightText = (text: string) => {
    if (!highlight?.trim()) return text;
    const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="rounded bg-primary/20 px-0.5 text-foreground">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="mt-6 space-y-2">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={item.title}
            className="overflow-hidden rounded-xl border border-border/50 bg-muted/20"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/40"
              aria-expanded={isOpen}
            >
              <span className="text-sm font-semibold">{highlightText(item.title)}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                  isOpen && "rotate-180"
                )}
              />
            </button>
            {isOpen && (
              <div className="space-y-3 border-t border-border/40 px-4 py-3">
                {item.content.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-sm leading-relaxed text-muted-foreground"
                  >
                    {highlightText(paragraph)}
                  </p>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TermsHero() {
  const readingMinutes = estimateReadingTimeMinutes();

  const handleDownloadPdf = () => {
    window.print();
  };

  return (
    <section className="relative overflow-hidden pt-28 pb-16 sm:pt-32 sm:pb-20 print:pt-8">
      <div className="landing-hero-glow pointer-events-none absolute inset-0 print:hidden" />
      <div className="landing-grid pointer-events-none absolute inset-0 opacity-20 print:hidden" />

      <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Badge variant="outline" className="mb-4 border-primary/30 bg-primary/5 text-primary">
            <Scale className="mr-1.5 h-3.5 w-3.5" />
            Documento oficial
          </Badge>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Termos de Uso da Plataforma{" "}
            <span className="athenas-gradient-text">Athenas IA</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Ao utilizar nossos serviços, você concorda com as regras que garantem
            segurança, transparência e o bom funcionamento da plataforma.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground">
            <span className="landing-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
              <FileText className="h-3.5 w-3.5 text-primary" />
              Versão {TERMS_META.version}
            </span>
            <span className="landing-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
              Atualizado em {TERMS_META.lastUpdated}
            </span>
            <span className="landing-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />~{readingMinutes} min de leitura
            </span>
          </div>

          <div className="mt-6 print:hidden">
            <Button variant="outline" size="sm" onClick={handleDownloadPdf}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Baixar PDF
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function SummaryCards() {
  return (
    <section className="pb-12 print:hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-6 text-center text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Resumo rápido
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {SUMMARY_CARDS.map((card, i) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="landing-glass rounded-2xl p-5 text-center"
            >
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <card.icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold">{card.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{card.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SectionBlock({
  section,
  highlight,
}: {
  section: TermsSection;
  highlight?: string;
}) {
  const highlightText = (text: string) => {
    if (!highlight?.trim()) return text;
    const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="rounded bg-primary/20 px-0.5 text-foreground">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <article
      id={section.id}
      className="scroll-mt-28 border-b border-border/40 pb-10 last:border-0 print:break-inside-avoid"
    >
      <h2 className="mb-4 text-2xl font-bold tracking-tight">
        {highlightText(section.title)}
      </h2>

      <div className="space-y-4">
        {section.content.map((paragraph) => (
          <p key={paragraph} className="leading-relaxed text-muted-foreground">
            {highlightText(paragraph)}
          </p>
        ))}
      </div>

      {section.id === "uso-plataforma" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_FEATURES.map((feature) => (
            <div key={feature.title} className="landing-glass rounded-xl p-4">
              <h3 className="mb-1 text-sm font-semibold text-primary">{feature.title}</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      )}

      {section.id === "ia-mae-filhas" && (
        <div className="mt-8">
          <h3 className="mb-4 text-lg font-semibold">
            Princípios de Uso da Inteligência Artificial
          </h3>
          <p className="mb-4 text-sm text-muted-foreground">
            A Athenas IA foi construída sobre pilares que reforçam credibilidade,
            governança e uso responsável — diferenciando nossa plataforma de soluções
            genéricas de IA.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {AI_PRINCIPLES.map((principle) => (
              <div
                key={principle.title}
                className="landing-glass rounded-xl border-primary/10 p-4"
              >
                <h4 className="mb-1.5 text-sm font-semibold text-primary">
                  {principle.title}
                </h4>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {principle.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {section.id === "responsabilidades" && (
        <div className="mt-8">
          <h3 className="mb-4 text-lg font-semibold">Condutas Proibidas</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {PROHIBITED_CONDUCT.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 dark:bg-red-950/20"
              >
                <div className="mb-2 flex items-center gap-2">
                  <item.icon className="h-4 w-4 text-red-500" />
                  <h4 className="text-sm font-semibold text-red-600 dark:text-red-400">
                    {item.title}
                  </h4>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {section.id === "assinaturas" && (
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {SUBSCRIPTION_PLANS.map((plan) => (
            <div key={plan.name} className="landing-glass rounded-xl p-4 text-center">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Plano
              </p>
              <p className="mt-1 text-lg font-bold">{plan.name}</p>
              <p className="text-sm font-semibold text-primary">{plan.price}</p>
              <p className="mt-2 text-xs text-muted-foreground">{plan.note}</p>
            </div>
          ))}
        </div>
      )}

      {section.id === "contato" && (
        <div className="landing-glass mt-6 rounded-2xl border-primary/20 p-6 sm:p-8">
          <h3 className="mb-4 text-lg font-semibold">{TERMS_META.company}</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                E-mail Jurídico
              </p>
              <a
                href={`mailto:${TERMS_META.legalEmail}`}
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Mail className="h-4 w-4" />
                {TERMS_META.legalEmail}
              </a>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Canal LGPD
              </p>
              <a
                href={`mailto:${TERMS_META.lgpdChannel}`}
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Mail className="h-4 w-4" />
                {TERMS_META.lgpdChannel}
              </a>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Canal de Suporte
              </p>
              <a
                href={`mailto:${TERMS_META.supportEmail}`}
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Mail className="h-4 w-4" />
                {TERMS_META.supportEmail}
              </a>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Telefone
              </p>
              <a
                href={`tel:${TERMS_META.supportPhone.replace(/\D/g, "")}`}
                className="flex items-center gap-2 text-sm hover:text-primary"
              >
                <Phone className="h-4 w-4" />
                {TERMS_META.supportPhone}
              </a>
            </div>
          </div>
        </div>
      )}

      {section.list && (
        <ul className="mt-4 space-y-2">
          {section.list.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              {highlightText(item)}
            </li>
          ))}
        </ul>
      )}

      {section.subsections?.map((sub) => (
        <div key={sub.title} className="mt-6">
          <h3 className="mb-2 text-base font-semibold">{highlightText(sub.title)}</h3>
          <ul className="space-y-1.5">
            {sub.items.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary/70" />
                {highlightText(item)}
              </li>
            ))}
          </ul>
        </div>
      ))}

      {section.accordion && (
        <TermsAccordion items={section.accordion} highlight={highlight} />
      )}
    </article>
  );
}

function LegalFooter() {
  return (
    <section className="border-t border-border/60 bg-muted/20 py-12 print:hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <History className="h-5 w-5 text-primary" />
              Histórico de versões
            </h3>
            <div className="space-y-4">
              {UPDATE_TIMELINE.map((entry, i) => (
                <div key={entry.version} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      v{entry.version}
                    </div>
                    {i < UPDATE_TIMELINE.length - 1 && (
                      <div className="mt-1 w-px flex-1 bg-border" />
                    )}
                  </div>
                  <div className="pb-4">
                    <p className="text-sm font-medium">{entry.date}</p>
                    <p className="text-xs text-muted-foreground">{entry.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="landing-glass rounded-2xl p-6">
            <h3 className="mb-4 text-lg font-semibold">Informações legais</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Última atualização</dt>
                <dd className="font-medium">{TERMS_META.lastUpdated}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Versão</dt>
                <dd className="font-medium">{TERMS_META.version}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Plataforma</dt>
                <dd className="font-medium">{TERMS_META.product}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Empresa</dt>
                <dd className="font-medium">{TERMS_META.company}</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/privacidade">Política de Privacidade</Link>
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Baixar PDF
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/">
                  <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                  Voltar ao início
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function TermsPageContent() {
  const [activeId, setActiveId] = useState("aceitacao");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredSections = useMemo(
    () => TERMS_SECTIONS.filter((s) => sectionMatchesQuery(s, searchQuery)),
    [searchQuery]
  );

  const handleNavigate = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveId(id);
    }
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0, 0.25, 0.5] }
    );

    TERMS_SECTIONS.forEach((section) => {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ReadingProgressBar />
      <Navbar />

      <main>
        <TermsHero />
        <SummaryCards />

        <section className="pb-20">
          <div className="mx-auto flex max-w-7xl gap-8 px-4 sm:px-6 lg:px-8">
            <TermsSidebar activeId={activeId} onNavigate={handleNavigate} />

            <div className="min-w-0 flex-1">
              <TermsSearch
                value={searchQuery}
                onChange={setSearchQuery}
                resultCount={filteredSections.length}
                className="mb-8 print:hidden"
              />

              {filteredSections.length === 0 ? (
                <div className="landing-glass rounded-2xl p-8 text-center">
                  <p className="text-muted-foreground">
                    Nenhuma seção encontrada para &ldquo;{searchQuery}&rdquo;.
                  </p>
                  <Button
                    variant="link"
                    className="mt-2"
                    onClick={() => setSearchQuery("")}
                  >
                    Limpar busca
                  </Button>
                </div>
              ) : (
                <div className="landing-glass rounded-2xl p-6 sm:p-8 lg:p-10">
                  {filteredSections.map((section) => (
                    <SectionBlock
                      key={section.id}
                      section={section}
                      highlight={searchQuery}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <LegalFooter />
      </main>

      <Footer />
    </div>
  );
}
