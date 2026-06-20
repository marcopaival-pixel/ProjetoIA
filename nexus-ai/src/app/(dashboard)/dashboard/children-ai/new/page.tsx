import { Header } from "@/components/layout/header";
import { NewChildAIWizard } from "@/components/children-ai/wizard";

export default function NewChildAIPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Nova IA Filha" />
      <div className="flex-1 overflow-y-auto p-6">
        <NewChildAIWizard />
      </div>
    </div>
  );
}
