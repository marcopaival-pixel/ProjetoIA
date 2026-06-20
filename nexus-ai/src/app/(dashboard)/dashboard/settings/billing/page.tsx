import { Header } from "@/components/layout/header";
import { BillingPage } from "@/components/billing/page";

export default function SettingsBillingPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Planos e Cobrança" />
      <div className="flex-1 overflow-y-auto p-6">
        <BillingPage />
      </div>
    </div>
  );
}
