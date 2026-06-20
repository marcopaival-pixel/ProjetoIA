import { DesktopDownloadPanel } from "@/components/desktop/download-panel";

export function DesktopClientDownload() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-white">Athenas Desktop</h2>
        <p className="text-gray-400 mt-1">
          Instale a assistente executiva no Windows conectada à sua IA Filha.
        </p>
      </div>
      <DesktopDownloadPanel
        apiPath="/api/dashboard/desktop/release"
        title="Instalador para clientes"
        description="Baixe o executável e instale no Windows. Só é possível usar IAs Filhas incluídas no seu plano. Com mais de 2 IAs, escolha qual instalar neste computador."
      />
    </div>
  );
}
