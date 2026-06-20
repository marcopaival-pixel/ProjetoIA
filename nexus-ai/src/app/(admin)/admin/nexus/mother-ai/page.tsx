import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { MotherAIPanel } from "@/components/mother-ai/panel";
import { DesktopDownloadPanel } from "@/components/desktop/download-panel";
import { parseMotherAvatarConfig } from "@/lib/mother-ai-config";
import { nexusCoreClient } from "@/lib/nexus-core-client";

export const metadata: Metadata = {
  title: "IA Mãe | Athenas Core",
  description: "Gerenciamento da IA Mãe do ecossistema.",
};

export default async function MotherAIPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.isSuperAdmin) {
    redirect("/login");
  }

  let motherAI: unknown = null;
  let loadError: string | null = null;

  try {
    motherAI = await nexusCoreClient.getMotherAI();
  } catch (error) {
    console.error("[MOTHER_AI_PAGE]", error);
    loadError =
      error instanceof Error
        ? error.message
        : "Não foi possível conectar ao Nexus Core. Verifique o banco ou serviço core.";
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-white gap-4 p-8">
        <p className="text-red-300">{loadError}</p>
        <p className="text-gray-400 text-sm text-center max-w-md">
          Confirme se o PostgreSQL está ativo e se `NEXUS_CORE_DATABASE_URL` ou `NEXUS_CORE_MODE`
          estão corretos no `.env`.
        </p>
      </div>
    );
  }

  if (!motherAI || typeof motherAI !== "object") {
    return (
      <div className="flex items-center justify-center h-full text-white">
        <p>A IA Mãe ainda não foi inicializada no sistema.</p>
      </div>
    );
  }

  const m = motherAI as {
    avatarConfig?: unknown;
    name: string;
    model: string;
    temperature: number;
    maxTokens: number;
    systemPrompt: string | null;
    voiceId: string | null;
    isActive: boolean;
  };

  const avatarConfig = parseMotherAvatarConfig(m.avatarConfig);

  const initialData = {
    name: m.name,
    model: m.model,
    temperature: m.temperature,
    maxTokens: m.maxTokens,
    systemPrompt: m.systemPrompt,
    voiceId: m.voiceId || "alloy",
    isActive: m.isActive,
    showWrittenResponse: avatarConfig.showWrittenResponse ?? true,
  };

  return (
    <div className="w-full h-full max-w-7xl mx-auto flex flex-col p-4 md:p-8 overflow-y-auto custom-scrollbar gap-8">
      <MotherAIPanel initialData={initialData} />
      <DesktopDownloadPanel
        apiPath="/api/admin/desktop/release"
        title="Athenas Nexus Desktop"
        description="Instalador exclusivo para super administradores. Conecta diretamente à IA Mãe com avatar e voz configurados no painel."
      />
    </div>
  );
}
