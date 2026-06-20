import { Header } from "@/components/layout/header";
import { GenerateChildAI } from "@/components/projects/generate-ai";

export default function GenerateChildAIPage({ params }: { params: { id: string } }) {
  return (
    <div className="flex flex-col h-full">
      <Header title="Gerar IA Filha" />
      <div className="flex-1 overflow-y-auto p-6">
        <GenerateChildAI projectId={params.id} />
      </div>
    </div>
  );
}
