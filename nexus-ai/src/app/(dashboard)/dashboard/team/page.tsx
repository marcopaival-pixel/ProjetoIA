import { Header } from "@/components/layout/header";
import { TeamPanel } from "@/components/team/panel";

export default function TeamPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Equipe" />
      <div className="flex-1 overflow-y-auto p-6">
        <TeamPanel />
      </div>
    </div>
  );
}
