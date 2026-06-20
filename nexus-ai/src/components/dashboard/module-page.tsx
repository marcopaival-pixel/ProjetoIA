import { Header } from "@/components/layout/header";
import { ModulePlaceholder } from "@/components/dashboard/module-placeholder";
import type { LucideIcon } from "lucide-react";

type ModulePageProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  features?: string[];
  phase?: string;
};

export function createModulePage({ title, description, icon, features, phase }: ModulePageProps) {
  return function ModulePage() {
    return (
      <div className="flex flex-col h-full">
        <Header title={title} />
        <div className="flex-1 overflow-y-auto p-6">
          <ModulePlaceholder
            title={title}
            description={description}
            icon={icon}
            features={features}
            phase={phase}
          />
        </div>
      </div>
    );
  };
}
