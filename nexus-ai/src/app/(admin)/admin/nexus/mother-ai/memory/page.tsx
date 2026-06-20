import { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MemoryPanel } from "@/components/learning/memory-panel";

export const metadata: Metadata = {
  title: "Memória da IA Mãe | Athenas Core",
  description: "Gerencie a memória de longo prazo da IA Mãe.",
};

export default function AdminMotherAIMemoryPage() {
  return (
    <div className="w-full h-full max-w-7xl mx-auto flex flex-col p-4 md:p-8 overflow-y-auto custom-scrollbar">
      <Link
        href="/admin/nexus/mother-ai"
        className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-[#00f0ff] transition mb-6 w-fit"
      >
        <ArrowLeft className="w-4 h-4" />
        Voltar para IA Mãe
      </Link>
      <MemoryPanel />
    </div>
  );
}
