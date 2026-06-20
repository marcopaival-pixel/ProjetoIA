import { Header } from "@/components/layout/header";
import { SuggestionsPanel } from "@/components/suggestions/panel";

export default function SuggestionsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Sugestões" />
      <div className="flex-1 overflow-y-auto p-6">
        <SuggestionsPanel />
      </div>
    </div>
  );
}
