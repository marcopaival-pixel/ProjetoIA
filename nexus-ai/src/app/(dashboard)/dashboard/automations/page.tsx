import { Header } from "@/components/layout/header";
import { AutomationsPanel } from "@/components/automations/panel";

export default function AutomationsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Automações" />
      <div className="flex-1 overflow-y-auto p-6">
        <AutomationsPanel />
      </div>
    </div>
  );
}
