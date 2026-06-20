import { Header } from "@/components/layout/header";
import { SubscriptionsTable } from "@/components/admin/subscriptions-table";

export default function AdminSubscriptionsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Assinaturas" />
      <div className="flex-1 overflow-y-auto p-6">
        <SubscriptionsTable />
      </div>
    </div>
  );
}
