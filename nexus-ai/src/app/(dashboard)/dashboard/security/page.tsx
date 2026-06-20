import { Header } from "@/components/layout/header";
import { SecurityPanel } from "@/components/security/panel";

export default function SecurityPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Segurança" />
      <div className="flex-1 overflow-y-auto p-6">
        <SecurityPanel />
      </div>
    </div>
  );
}
