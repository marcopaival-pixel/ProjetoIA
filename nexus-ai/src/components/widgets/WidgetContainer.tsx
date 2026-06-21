import React from "react";
import { getMotherScreen } from "@/lib/mother-screens/registry";
import { WeatherWidget } from "./WeatherWidget";
import { MotherScreenWidget } from "./MotherScreenWidget";

type WidgetContainerProps = {
  widgetId: string;
  data?: Record<string, unknown>;
  onClose?: () => void;
  fullScreen?: boolean;
};

export function WidgetContainer({ widgetId, data, onClose, fullScreen }: WidgetContainerProps) {
  const screen = getMotherScreen(widgetId);

  return (
    <div className="flex flex-col h-full bg-slate-950/50 rounded-2xl overflow-hidden border border-slate-800 shadow-xl relative">
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
        <div>
          <h4 className="text-sm font-medium text-slate-200">
            {screen?.name ?? "Central de Widgets"}
          </h4>
          {screen?.description && (
            <p className="text-[10px] text-slate-500 mt-0.5">{screen.description}</p>
          )}
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors text-xl leading-none px-2"
            title="Fechar tela"
          >
            ×
          </button>
        )}
      </div>
      <div className="flex-1 p-4 overflow-y-auto min-h-[60vh]">
        {widgetId === "weather" ? (
          <WeatherWidget data={data} fullScreen={fullScreen} />
        ) : screen ? (
          <MotherScreenWidget screenId={widgetId} data={data} fullScreen={fullScreen} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <h3>Tela não encontrada</h3>
            <p className="text-sm text-center mt-2">
              O template <strong>{widgetId}</strong> não está registrado na Biblioteca de Telas.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
