import { Header } from "@/components/layout/header";
import { AlertsPanel } from "@/components/admin/alerts-panel";

export default function AdminAlertsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Central de Alertas" />
      <div className="flex-1 overflow-y-auto p-6">
        <AlertsPanel />
      </div>
    </div>
  );
}
