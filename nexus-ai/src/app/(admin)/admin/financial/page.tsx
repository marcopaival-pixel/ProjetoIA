import { Header } from "@/components/layout/header";
import { FinancialDashboard } from "@/components/admin/financial-dashboard";

export default function AdminFinancialPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Financeiro" />
      <div className="flex-1 overflow-y-auto p-6">
        <FinancialDashboard />
      </div>
    </div>
  );
}
