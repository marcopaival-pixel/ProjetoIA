import { Header } from "@/components/layout/header";
import { OrganizationsTable } from "@/components/admin/organizations-table";

export default function AdminOrganizationsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Empresas" />
      <div className="flex-1 overflow-y-auto p-6">
        <OrganizationsTable />
      </div>
    </div>
  );
}
