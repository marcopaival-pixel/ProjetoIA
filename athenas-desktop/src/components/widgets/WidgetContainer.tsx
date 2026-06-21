import React from "react";
import { WeatherWidget } from "./WeatherWidget";
import { MotherScreenWidget } from "./MotherScreenWidget";
import { isKnownScreen } from "../../lib/mother-screens";

type WidgetContainerProps = {
  widgetId: string;
  data?: Record<string, unknown>;
};

export function WidgetContainer({ widgetId, data }: WidgetContainerProps) {
  if (widgetId === "weather") {
    return <WeatherWidget data={data} />;
  }

  if (isKnownScreen(widgetId)) {
    return <MotherScreenWidget screenId={widgetId} data={data} />;
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        color: "#a1a1aa",
        background: "rgba(20, 20, 25, 0.4)",
        borderRadius: "16px",
        padding: "20px",
        border: "1px dashed rgba(255, 255, 255, 0.1)",
      }}
    >
      <h3>Widget não encontrado</h3>
      <p>
        O template para o widget <strong>{widgetId}</strong> não está registrado na Central.
      </p>
    </div>
  );
}
