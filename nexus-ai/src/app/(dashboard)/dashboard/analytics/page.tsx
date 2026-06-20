import { Header } from "@/components/layout/header";
import { AnalyticsDashboard } from "@/components/analytics/dashboard";

export default function AnalyticsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Analytics" />
      <div className="flex-1 overflow-y-auto p-6">
        <AnalyticsDashboard />
      </div>
    </div>
  );
}
