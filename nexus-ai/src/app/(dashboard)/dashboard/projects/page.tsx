import { Header } from "@/components/layout/header";
import { ProjectsHub } from "@/components/projects/hub";

export default function ProjectsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Meus Projetos" />
      <div className="flex-1 overflow-y-auto p-6">
        <ProjectsHub />
      </div>
    </div>
  );
}
