import { Header } from "@/components/layout/header";
import { NewProjectWizard } from "@/components/projects/new-wizard";

export default function NewProjectPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Cadastrar Projeto" />
      <div className="flex-1 overflow-y-auto p-6">
        <NewProjectWizard />
      </div>
    </div>
  );
}
