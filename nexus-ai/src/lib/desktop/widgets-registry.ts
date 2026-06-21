import { MOTHER_SCREENS, type MotherScreenDefinition } from "@/lib/mother-screens/registry";

export type WidgetComponentType =
  | "TEXT"
  | "IMAGE"
  | "CHART"
  | "MAP"
  | "WEATHER_HOURLY"
  | "WEATHER_DAILY"
  | "METRIC_CARD"
  | "LIST"
  | "FEED"
  | "TIMELINE";

export type WidgetComponent = {
  id: string;
  type: WidgetComponentType;
  label: string;
};

export type WidgetTemplate = {
  id: string;
  name: string;
  description: string;
  apiUrl?: string;
  layout: string;
  components: WidgetComponent[];
  permissions: string[];
};

function toWidgetTemplate(screen: MotherScreenDefinition): WidgetTemplate {
  return {
    id: screen.id,
    name: screen.name,
    description: screen.description,
    layout: screen.layout,
    permissions: screen.permissions,
    components: [
      ...screen.metrics.map((metric) => ({
        id: metric.label.toLowerCase().replace(/\s+/g, "_"),
        type: "METRIC_CARD" as const,
        label: metric.label,
      })),
      ...screen.items.slice(0, 3).map((item, index) => ({
        id: `item_${index}`,
        type: "LIST" as const,
        label: item.title,
      })),
    ],
    ...(screen.id === "weather" ? { apiUrl: "/api/external/weather" } : {}),
  };
}

export const WIDGET_REGISTRY: Record<string, WidgetTemplate> = Object.fromEntries(
  Object.values(MOTHER_SCREENS).map((screen) => [screen.id, toWidgetTemplate(screen)])
);

export function getWidgetTemplate(id: string): WidgetTemplate | undefined {
  return WIDGET_REGISTRY[id];
}
