import { Header } from "@/components/layout/header";
import { AgentsPanel } from "@/components/agents/panel";

export default function AgentsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Agentes Especializados" />
      <div className="flex-1 overflow-y-auto p-6">
        <AgentsPanel />
      </div>
    </div>
  );
}
