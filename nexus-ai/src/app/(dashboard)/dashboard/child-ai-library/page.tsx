import { Header } from "@/components/layout/header";
import { ChildAILibraryCatalog } from "@/components/child-ai-library/catalog";

export default function ChildAILibraryPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Biblioteca de IAs Filhas" />
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <ChildAILibraryCatalog />
      </div>
    </div>
  );
}
