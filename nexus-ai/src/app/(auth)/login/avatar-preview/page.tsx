"use client";

import { useState } from "react";
import { LumenAvatar, type LumenState, type LumenSize } from "@/components/avatar/lumen-avatar";
import { ChildAIAvatar } from "@/components/children-ai/avatar";
import { HUDAvatar } from "@/components/avatar/hud-avatar";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

const STATES: LumenState[] = ["idle", "listening", "thinking", "speaking"];
const SIZES: LumenSize[] = ["sm", "md", "lg", "xl", "hero"];

const PALETTES = [
  { name: "Índigo (padrão)", primary: "#6366f1", secondary: "#a5b4fc" },
  { name: "Violeta", primary: "#8b5cf6", secondary: "#c4b5fd" },
  { name: "Cyan suave", primary: "#22d3ee", secondary: "#67e8f9" },
  { name: "Rosa", primary: "#ec4899", secondary: "#f9a8d4" },
  { name: "Esmeralda", primary: "#10b981", secondary: "#6ee7b7" },
];

export default function AvatarPreviewPage() {
  const [state, setState] = useState<LumenState>("idle");
  const [palette, setPalette] = useState(0);

  const { primary, secondary, name: paletteName } = PALETTES[palette];

  return (
    <div className="min-h-screen bg-[#030305] text-white">
      <div className="border-b border-white/5 px-6 py-4 flex items-center gap-4">
        <Link
          href="/login"
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition"
        >
          <ArrowLeft size={16} />
          Voltar ao login
        </Link>
        <div className="h-4 w-px bg-white/10" />
        <h1 className="text-sm font-medium text-slate-300">
          Preview — <span className="text-indigo-400">Lumen Avatar</span> (novo)
        </h1>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10 space-y-14">
        {/* Hero showcase */}
        <section className="text-center space-y-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-indigo-400 mb-3">Proposta de identidade visual</p>
            <h2 className="text-3xl font-semibold tracking-tight mb-2">Lumen Avatar</h2>
            <p className="text-slate-400 max-w-lg mx-auto text-sm leading-relaxed">
              Avatar orgânico e minimalista — sem o visual militar/HUD da IA Mãe.
              Pensado para login, onboarding e marca da plataforma.
            </p>
          </div>

          <div className="flex justify-center py-8">
            <LumenAvatar
              state={state}
              primaryColor={primary}
              secondaryColor={secondary}
              size="hero"
              showLabel
              label="Nexus AI"
            />
          </div>

          {/* State controls */}
          <div className="flex flex-wrap justify-center gap-2">
            {STATES.map((s) => (
              <button
                key={s}
                onClick={() => setState(s)}
                className={`px-4 py-2 rounded-full text-xs font-medium transition ${
                  state === s
                    ? "bg-indigo-600 text-white"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Palette */}
          <div className="flex flex-wrap justify-center gap-2">
            {PALETTES.map((p, i) => (
              <button
                key={p.name}
                onClick={() => setPalette(i)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs transition border ${
                  palette === i
                    ? "border-white/20 bg-white/10 text-white"
                    : "border-transparent text-slate-500 hover:text-slate-300"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ background: p.primary }}
                />
                {p.name}
              </button>
            ))}
          </div>
        </section>

        {/* Sizes */}
        <section>
          <h3 className="text-lg font-semibold mb-6 text-center">Tamanhos</h3>
          <div className="flex flex-wrap items-end justify-center gap-10">
            {SIZES.map((s) => (
              <div key={s} className="flex flex-col items-center gap-3">
                <LumenAvatar state={state} primaryColor={primary} secondaryColor={secondary} size={s} />
                <span className="text-xs text-slate-500 uppercase tracking-wider">{s}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Comparison */}
        <section>
          <h3 className="text-lg font-semibold mb-2 text-center">Comparativo</h3>
          <p className="text-center text-slate-500 text-sm mb-8">
            Lumen (novo) vs avatares atuais — paleta: {paletteName}
          </p>
          <div className="grid md:grid-cols-3 gap-6">
            <CompareCard
              title="Lumen Avatar"
              badge="NOVO — proposto"
              badgeColor="bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
            >
              <LumenAvatar state={state} primaryColor={primary} secondaryColor={secondary} size="xl" showLabel label="Plataforma" />
            </CompareCard>

            <CompareCard
              title="ChildAIAvatar"
              badge="Login atual"
              badgeColor="bg-amber-500/20 text-amber-400 border-amber-500/30"
            >
              <ChildAIAvatar state={state} primaryColor={primary} size="xl" aiName="Sua IA" showLabel />
            </CompareCard>

            <CompareCard
              title="HUDAvatar Premium"
              badge="IA Mãe"
              badgeColor="bg-red-500/20 text-red-400 border-red-500/30"
            >
              <HUDAvatar state={state} primaryColor="#00f0ff" size="xl" premium showLabel aiName="IA Mãe" />
            </CompareCard>
          </div>
        </section>

        {/* Login mockup */}
        <section>
          <h3 className="text-lg font-semibold mb-6 text-center">Como ficaria no login</h3>
          <div className="max-w-4xl mx-auto rounded-2xl border border-white/8 overflow-hidden bg-[#050508]">
            <div className="grid md:grid-cols-2 min-h-[420px]">
              <div className="flex flex-col items-center justify-center p-10 relative">
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(99,102,241,0.08) 0%, transparent 70%)",
                  }}
                />
                <div className="relative z-10 flex flex-col items-center gap-6">
                  <LumenAvatar
                    state="idle"
                    primaryColor={primary}
                    secondaryColor={secondary}
                    size="lg"
                  />
                  <div className="text-center">
                    <p className="text-xs uppercase tracking-[0.15em] text-indigo-400 mb-2">
                      Plataforma de inteligência artificial
                    </p>
                    <h4 className="text-xl font-semibold tracking-tight text-white mb-1">
                      Sua IA, feita para o seu negócio
                    </h4>
                    <p className="text-sm text-slate-500 max-w-xs">
                      Crie, treine e opere assistentes especializados.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center p-8 border-t md:border-t-0 md:border-l border-white/5 bg-[#080810]/80">
                <div className="w-full max-w-xs space-y-4 opacity-60 pointer-events-none">
                  <div>
                    <h4 className="text-lg font-semibold text-white mb-1">Bem-vindo de volta</h4>
                    <p className="text-xs text-slate-500">Acesse o painel da sua IA</p>
                  </div>
                  <div className="h-10 rounded-xl bg-white/5 border border-white/8" />
                  <div className="h-10 rounded-xl bg-white/5 border border-white/8" />
                  <div className="h-10 rounded-xl bg-indigo-600/80" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <p className="text-center text-slate-600 text-xs pb-8">
          O Lumen Avatar está ativo em <Link href="/login" className="text-indigo-400 hover:underline">/login</Link>.
        </p>
      </div>
    </div>
  );
}

function CompareCard({
  title,
  badge,
  badgeColor,
  children,
}: {
  title: string;
  badge: string;
  badgeColor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-[#0a0a10] p-6 flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between">
        <span className="text-sm font-medium text-slate-300">{title}</span>
        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${badgeColor}`}>{badge}</span>
      </div>
      <div className="py-4">{children}</div>
    </div>
  );
}
