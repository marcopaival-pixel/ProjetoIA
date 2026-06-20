import { Header } from "@/components/layout/header";
import { SettingsTabs } from "./components/settings-tabs";

export default function SettingsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Configurações" />
      <div className="flex-1 overflow-y-auto p-6">
        <SettingsTabs />
      </div>
    </div>
  );
}
