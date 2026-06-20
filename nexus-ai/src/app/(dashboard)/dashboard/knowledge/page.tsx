import { Header } from "@/components/layout/header";
import { KnowledgeBase } from "@/components/knowledge/base";

export default function KnowledgePage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Central de Conhecimento" />
      <div className="flex-1 overflow-y-auto p-6">
        <KnowledgeBase />
      </div>
    </div>
  );
}
