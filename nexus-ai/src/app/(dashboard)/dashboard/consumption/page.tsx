import { ConsumptionDashboard } from "@/components/consumption/consumption-dashboard";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Consumo de IA",
  description: "Monitoramento e gestão de consumo da sua IA",
};

export default function ConsumptionPage() {
  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto w-full">
      <ConsumptionDashboard />
    </div>
  );
}
