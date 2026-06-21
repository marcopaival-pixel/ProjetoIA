import React from "react";
import { getMotherScreen, type MotherScreenDefinition } from "@/lib/mother-screens/registry";

type MotherScreenWidgetProps = {
  screenId: string;
  data?: Record<string, unknown>;
  fullScreen?: boolean;
};

const toneClasses: Record<string, string> = {
  cyan: "text-sky-400",
  green: "text-emerald-400",
  amber: "text-amber-400",
  red: "text-red-400",
  purple: "text-purple-400",
};

const badgeClasses: Record<string, string> = {
  cyan: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  green: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  amber: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  red: "bg-red-500/15 text-red-300 border-red-500/30",
  purple: "bg-purple-500/15 text-purple-300 border-purple-500/30",
};

function ScreenContent({ screen, fullScreen }: { screen: MotherScreenDefinition; fullScreen?: boolean }) {
  return (
    <div className={`flex flex-col w-full h-full text-slate-100 ${fullScreen ? "p-1" : ""}`}>
      <div className={`grid gap-4 ${fullScreen ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1"}`}>
        <div className={`flex flex-col gap-4 ${fullScreen ? "lg:col-span-8" : ""}`}>
          <div
            className="rounded-2xl border border-white/5 p-6 min-h-[220px] flex flex-col justify-between relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${screen.accentColor}18 0%, rgba(15,23,42,0.9) 100%)`,
            }}
          >
            <div>
              <p className="text-xs uppercase tracking-widest text-slate-400 mb-2">{screen.name}</p>
              <h2 className="text-3xl font-semibold text-white">{screen.hero.title}</h2>
              <p className="text-slate-300 mt-2">{screen.hero.subtitle}</p>
            </div>
            {screen.hero.highlight && (
              <div className="mt-6 flex items-end gap-3">
                <span className="text-5xl font-light text-white">{screen.hero.highlight}</span>
                {screen.hero.highlightLabel && (
                  <span className="text-sm text-slate-400 pb-2">{screen.hero.highlightLabel}</span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {screen.metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-white/5 bg-slate-900/60 p-4 text-center"
              >
                <p className="text-[10px] uppercase tracking-wider text-slate-500">{metric.label}</p>
                <p className={`text-xl font-semibold mt-1 ${toneClasses[metric.tone ?? "cyan"]}`}>
                  {metric.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-white/5 bg-slate-900/50 p-4">
            <h3 className="text-xs uppercase tracking-widest text-slate-500 mb-4">Destaques</h3>
            <div className="space-y-3">
              {screen.items.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-black/20 border border-white/5"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-100 truncate">{item.title}</p>
                    {item.subtitle && (
                      <p className="text-sm text-slate-400 mt-0.5">{item.subtitle}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.meta && <span className="text-xs text-slate-500">{item.meta}</span>}
                    {item.badge && (
                      <span
                        className={`text-[10px] px-2 py-1 rounded-full border ${
                          badgeClasses[item.badgeTone ?? "cyan"]
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {screen.sidePanel && (
          <div className={`flex flex-col gap-4 ${fullScreen ? "lg:col-span-4" : ""}`}>
            <div className="rounded-2xl border border-white/5 bg-slate-900/50 p-4 flex-1">
              <h3 className="text-xs uppercase tracking-widest text-slate-500 mb-4">
                {screen.sidePanel.title}
              </h3>
              <div className="space-y-3">
                {screen.sidePanel.items.map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center justify-between py-2 border-b border-white/5 last:border-0"
                  >
                    <div>
                      <p className="text-sm text-slate-200">{item.title}</p>
                      {item.subtitle && (
                        <p className="text-xs text-slate-500">{item.subtitle}</p>
                      )}
                    </div>
                    {item.badge && <span className="text-lg">{item.badge}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function MotherScreenWidget({ screenId, data, fullScreen }: MotherScreenWidgetProps) {
  const resolvedId = (data?.screenId as string) || screenId;
  const screen = getMotherScreen(resolvedId);

  if (!screen) {
    return (
      <div className="flex items-center justify-center h-full text-slate-500">
        Tela <strong className="mx-1">{resolvedId}</strong> não encontrada na biblioteca.
      </div>
    );
  }

  return <ScreenContent screen={screen} fullScreen={fullScreen} />;
}
