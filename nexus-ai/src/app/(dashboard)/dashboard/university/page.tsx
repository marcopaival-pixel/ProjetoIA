import { Header } from "@/components/layout/header";
import { UniversityPanel } from "@/components/university/panel";

export default function UniversityPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Universidade da IA" />
      <div className="flex-1 overflow-y-auto p-6">
        <UniversityPanel />
      </div>
    </div>
  );
}
