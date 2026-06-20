import { Metadata } from "next";
import { NexusCommandCenter } from "@/components/mother-ai/nexus-command-center";

export const metadata: Metadata = {
  title: "Athenas IA Mãe | Centro de Comando",
  description: "Centro de Comando da IA Mãe do seu Ecossistema",
};

export default function NexusAdminPage() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center overflow-y-auto p-4">
      <NexusCommandCenter />
    </div>
  );
}
