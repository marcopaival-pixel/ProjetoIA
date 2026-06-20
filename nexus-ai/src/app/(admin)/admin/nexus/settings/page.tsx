import { Metadata } from "next";
import { SettingsPanel } from "@/components/admin/settings-panel";

export const metadata: Metadata = {
  title: "Configurações | Athenas Core",
  description: "Configurações avançadas do sistema Nexus.",
};

export default function NexusSettingsPage() {
  return (
    <div className="w-full h-full max-w-5xl mx-auto flex flex-col pt-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white tracking-widest">
          CONFIGURAÇÕES <span className="text-[#00f0ff]">DO SISTEMA</span>
        </h2>
        <p className="text-gray-400 mt-2 text-sm tracking-wider">
          Gerencie permissões, integrações e parâmetros da IA Mãe.
        </p>
      </div>
      <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar pb-20">
        <SettingsPanel />
      </div>
    </div>
  );
}
