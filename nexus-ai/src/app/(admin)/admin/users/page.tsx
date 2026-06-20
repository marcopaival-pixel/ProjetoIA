import { Header } from "@/components/layout/header";
import { UsersTable } from "@/components/admin/users-table";

export default function AdminUsersPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Usuários" />
      <div className="flex-1 overflow-y-auto p-6">
        <UsersTable />
      </div>
    </div>
  );}
