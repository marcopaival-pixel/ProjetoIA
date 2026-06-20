import { Header } from "@/components/layout/header";
import { SettingsPanel } from "@/components/admin/settings-panel";

export default function AdminSettingsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Configurações do Sistema" />
      <div className="flex-1 overflow-y-auto p-6">
        <SettingsPanel />
      </div>
    </div>
  );
}
