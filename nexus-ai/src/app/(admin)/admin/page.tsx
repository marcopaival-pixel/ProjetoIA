import { Header } from "@/components/layout/header";
import { AdminOverview } from "@/components/admin/overview";

export default function AdminPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Super Admin — Visão Geral" />
      <div className="flex-1 overflow-y-auto p-6">
        <AdminOverview />
      </div>
    </div>
  );
}
