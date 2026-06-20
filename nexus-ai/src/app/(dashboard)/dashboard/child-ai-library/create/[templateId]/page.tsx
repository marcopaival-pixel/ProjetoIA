import { notFound } from "next/navigation";
import { Header } from "@/components/layout/header";
import { ChildAILibraryWizard } from "@/components/child-ai-library/wizard";
import { getLibraryTemplate } from "@/lib/child-ai-library/templates";

type PageProps = {
  params: Promise<{ templateId: string }>;
};

export default async function CreateFromLibraryPage({ params }: PageProps) {
  const { templateId } = await params;
  const template = getLibraryTemplate(templateId);

  if (!template) notFound();

  return (
    <div className="flex flex-col h-full">
      <Header title={`Criar IA — ${template.name}`} />
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <ChildAILibraryWizard template={template} />
      </div>
    </div>
  );
}
