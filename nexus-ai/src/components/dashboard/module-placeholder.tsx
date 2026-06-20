import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type ModulePlaceholderProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  features?: string[];
  phase?: string;
};

export function ModulePlaceholder({
  title,
  description,
  icon: Icon,
  features,
  phase = "Fase 2",
}: ModulePlaceholderProps) {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-[#0d0d14] border border-white/5 rounded-2xl p-8">
        <div className="flex items-start gap-5 mb-6">
          <div className="w-14 h-14 rounded-2xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
            <Icon className="w-7 h-7 text-purple-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
            <p className="text-gray-400 leading-relaxed">{description}</p>
          </div>
        </div>

        {features && features.length > 0 && (
          <div className="space-y-2 mb-6">
            <p className="text-gray-500 text-sm uppercase tracking-wide">Funcionalidades previstas</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-center gap-2 text-gray-300 text-sm bg-white/3 rounded-lg px-3 py-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400 flex-shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={cn(
          "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium",
          "bg-amber-500/10 text-amber-400 border border-amber-500/20"
        )}>
          Em desenvolvimento — {phase}
        </div>
      </div>
    </div>
  );
}
