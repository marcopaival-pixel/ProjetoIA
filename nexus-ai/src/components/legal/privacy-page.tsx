"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Mail,
  Phone,
  Shield,
  History,
} from "lucide-react";
import { Navbar } from "@/components/landing/navbar";
import { Footer } from "@/components/landing/footer";
import { ReadingProgressBar } from "@/components/legal/reading-progress-bar";
import { PrivacySearch } from "@/components/legal/privacy-search";
import { PrivacySidebar } from "@/components/legal/privacy-sidebar";
import { CookieConsentPanel } from "@/components/legal/cookie-consent-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  PRIVACY_META,
  HERO_PILLARS,
  SUMMARY_CARDS,
  PRIVACY_SECTIONS,
  USER_RIGHTS,
  SECURITY_FEATURES,
  ETHICS_PRINCIPLES,
  UPDATE_TIMELINE,
  type PrivacySection,
} from "@/lib/legal/privacy-content";

function sectionMatchesQuery(section: PrivacySection, query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  const haystack = [
    section.title,
    ...section.content,
    ...(section.list ?? []),
    ...(section.subsections?.flatMap((s) => [s.title, ...s.items]) ?? []),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

function PrivacyHero() {
  return (
    <section className="relative overflow-hidden pt-28 pb-16 sm:pt-32 sm:pb-20">
      <div className="landing-hero-glow pointer-events-none absolute inset-0" />
      <div className="landing-grid pointer-events-none absolute inset-0 opacity-20" />

      <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Badge variant="outline" className="mb-4 border-primary/30 bg-primary/5 text-primary">
            <Shield className="mr-1.5 h-3.5 w-3.5" />
            Documento oficial
          </Badge>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Política de Privacidade e{" "}
            <span className="athenas-gradient-text">Proteção de Dados</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Seu direito à privacidade é uma prioridade para a Paiva Tech Solutions.
            Tratamos seus dados com transparência, segurança e em conformidade com a LGPD.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {HERO_PILLARS.map((pillar) => (
              <div
                key={pillar.label}
                className="landing-glass flex items-center gap-2 rounded-full px-4 py-2"
              >
                <pillar.icon className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">{pillar.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground">
            <span>Versão {PRIVACY_META.version}</span>
            <span aria-hidden>•</span>
            <span>Atualizado em {PRIVACY_META.lastUpdated}</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function SummaryCards() {
  return (
    <section className="pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
  section: PrivacySection;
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
      className="scroll-mt-28 border-b border-border/40 pb-10 last:border-0"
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

      {section.id === "seguranca" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {SECURITY_FEATURES.map((feature) => (
            <div key={feature.title} className="landing-glass rounded-xl p-4">
              <h3 className="mb-1 text-sm font-semibold">{feature.title}</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      )}

      {section.id === "etica-digital" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ETHICS_PRINCIPLES.map((principle) => (
            <div
              key={principle.title}
              className="landing-glass rounded-xl border-primary/10 p-4"
            >
              <h3 className="mb-1.5 text-sm font-semibold text-primary">
                {principle.title}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {principle.description}
              </p>
            </div>
          ))}
        </div>
      )}

      {section.id === "direitos-usuario" && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {USER_RIGHTS.map((right) => (
            <div
              key={right}
              className="flex items-center gap-2 rounded-xl border border-border/50 bg-muted/30 px-4 py-3"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              <span className="text-sm">{right}</span>
            </div>
          ))}
        </div>
      )}

      {section.id === "cookies" && (
        <div className="mt-6">
          <CookieConsentPanel />
        </div>
      )}

      {section.id === "contato" && (
        <div className="landing-glass mt-6 rounded-2xl border-primary/20 p-6 sm:p-8">
          <h3 className="mb-4 text-lg font-semibold">{PRIVACY_META.company}</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                E-mail (DPO)
              </p>
              <a
                href={`mailto:${PRIVACY_META.dpoEmail}`}
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Mail className="h-4 w-4" />
                {PRIVACY_META.dpoEmail}
              </a>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Telefone
              </p>
              <a
                href={`tel:${PRIVACY_META.dpoPhone.replace(/\D/g, "")}`}
                className="flex items-center gap-2 text-sm hover:text-primary"
              >
                <Phone className="h-4 w-4" />
                {PRIVACY_META.dpoPhone}
              </a>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Canal LGPD
              </p>
              <a
                href={`mailto:${PRIVACY_META.lgpdChannel}`}
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Mail className="h-4 w-4" />
                {PRIVACY_META.lgpdChannel}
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
          <h3 className="mb-2 text-base font-semibold">{sub.title}</h3>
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
    </article>
  );
}

function LegalFooter() {
  return (
    <section className="border-t border-border/60 bg-muted/20 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <History className="h-5 w-5 text-primary" />
              Histórico de atualizações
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
                <dd className="font-medium">{PRIVACY_META.lastUpdated}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Versão</dt>
                <dd className="font-medium">{PRIVACY_META.version}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Plataforma</dt>
                <dd className="font-medium">{PRIVACY_META.product}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Controlador</dt>
                <dd className="font-medium">{PRIVACY_META.company}</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/termos">Termos de Uso</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href="#cookies">Política de Cookies</a>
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

export function PrivacyPageContent() {
  const [activeId, setActiveId] = useState("introducao");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredSections = useMemo(
    () => PRIVACY_SECTIONS.filter((s) => sectionMatchesQuery(s, searchQuery)),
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

    PRIVACY_SECTIONS.forEach((section) => {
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
        <PrivacyHero />
        <SummaryCards />

        <section className="pb-20">
          <div className="mx-auto flex max-w-7xl gap-8 px-4 sm:px-6 lg:px-8">
            <PrivacySidebar activeId={activeId} onNavigate={handleNavigate} />

            <div className="min-w-0 flex-1">
              <PrivacySearch
                value={searchQuery}
                onChange={setSearchQuery}
                resultCount={filteredSections.length}
                className="mb-8"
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
