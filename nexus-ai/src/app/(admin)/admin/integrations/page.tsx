import { Header } from "@/components/layout/header";
import { IntegrationsPanel } from "@/components/integrations/panel";

export default function AdminIntegrationsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Integrações globais" />
      <div className="flex-1 overflow-y-auto p-6">
        <IntegrationsPanel />
      </div>
    </div>
  );
}
