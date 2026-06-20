"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MotherAIAvatarHero } from "./avatar-hero";

export function NexusCommandCenter() {
  return (
    <div className="flex flex-col items-center justify-center gap-8 py-8 px-4 text-center">
      <MotherAIAvatarHero size="xl" primaryColor="#00f0ff" isActive premium />

      <div className="space-y-3 max-w-lg">
        <h1 className="text-3xl md:text-4xl font-bold tracking-widest text-white">
          ATHENAS <span className="text-[#00f0ff]">IA MÃE</span>
        </h1>
        <p className="text-gray-400 text-sm md:text-base leading-relaxed">
          Centro de comando do ecossistema. Gerencie IAs filhas, memória, treinamento e automações.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/admin/nexus/operations-center"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00f0ff] text-slate-950 text-sm font-semibold hover:bg-[#00f0ff]/90 transition shadow-[0_0_15px_rgba(0,240,255,0.4)]"
        >
          Centro de Operações
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          href="/admin/nexus/mother-ai"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00f0ff]/15 border border-[#00f0ff]/30 text-[#00f0ff] text-sm font-medium hover:bg-[#00f0ff]/25 transition"
        >
          Configurar IA Mãe
        </Link>
        <Link
          href="/admin/nexus/child-ais"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/80 text-sm font-medium hover:bg-white/10 transition"
        >
          IAs Filhas
        </Link>
      </div>
    </div>
  );
}
