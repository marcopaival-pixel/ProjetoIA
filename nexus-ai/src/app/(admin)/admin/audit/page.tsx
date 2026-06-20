import { Header } from "@/components/layout/header";
import { SystemLogs } from "@/components/admin/system-logs";

export default function AdminAuditPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Auditoria de Sistema" />
      <div className="flex-1 overflow-y-auto p-6">
        <SystemLogs />
      </div>
    </div>
  );
}
