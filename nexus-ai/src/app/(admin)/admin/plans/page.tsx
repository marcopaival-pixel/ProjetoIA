import { Header } from "@/components/layout/header";
import { PlansTable } from "@/components/admin/plans-table";

export default function AdminPlansPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Planos" />
      <div className="flex-1 overflow-y-auto p-6">
        <PlansTable />
      </div>
    </div>
  );
}
