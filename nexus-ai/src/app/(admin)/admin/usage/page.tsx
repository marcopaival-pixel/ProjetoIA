import { Header } from "@/components/layout/header";
import { ConsumptionDashboard } from "@/components/consumption/consumption-dashboard";

export default function AdminUsagePage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Consumo de IA" />
      <div className="flex-1 overflow-y-auto p-6">
        <ConsumptionDashboard />
      </div>
    </div>
  );
}
