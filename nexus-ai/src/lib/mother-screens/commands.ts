import { getMotherScreen, MOTHER_SCREEN_LIST, type MotherScreenDefinition } from "./registry";

export type ResolvedMotherScreen = {
  screenId: string;
  screen: MotherScreenDefinition;
  data: Record<string, unknown>;
};

export function resolveMotherScreenFromText(text: string): ResolvedMotherScreen | null {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return null;

  for (const screen of MOTHER_SCREEN_LIST) {
    if (screen.commandPatterns.some((pattern) => pattern.test(normalized))) {
      return {
        screenId: screen.id,
        screen,
        data: { screenId: screen.id, title: screen.name },
      };
    }
  }

  const openMatch = normalized.match(
    /(?:abrir|mostrar|ver|exibir)\s+(?:o\s+|a\s+)?(.+)/
  );
  if (openMatch?.[1]) {
    const target = openMatch[1].replace(/[?.!]+$/, "").trim();
    for (const screen of MOTHER_SCREEN_LIST) {
      if (
        screen.aliases.some(
          (alias) => target.includes(alias) || alias.includes(target)
        )
      ) {
        return {
          screenId: screen.id,
          screen,
          data: { screenId: screen.id, title: screen.name },
        };
      }
    }
  }

  return null;
}

export function isMotherScreenCommand(text: string): boolean {
  return resolveMotherScreenFromText(text) !== null;
}

/** @deprecated Use resolveMotherScreenFromText */
export function isWeatherCommand(text: string): boolean {
  return resolveMotherScreenFromText(text)?.screenId === "weather";
}

/** @deprecated Use resolveMotherScreenFromText */
export function parseWeatherWidgetData(text: string, fallbackCity = "São Paulo, SP") {
  const resolved = resolveMotherScreenFromText(text);
  if (resolved?.screenId === "weather") {
    const cityMatch = text.match(
      /(?:clima|tempo|temperatura|previs[aã]o)\s+(?:de|em|para|na|no)\s+(.+)/i
    );
    const location = cityMatch?.[1]?.replace(/[?.!]+$/, "").trim();
    return { location: location || fallbackCity, screenId: "weather" };
  }
  return resolved?.data ?? { location: fallbackCity, screenId: "weather" };
}

export const MOTHER_SCREEN_EVENT = "nexus-ai-show-mother-screen";

export function dispatchMotherScreen(screenId: string, data?: Record<string, unknown>) {
  window.dispatchEvent(
    new CustomEvent(MOTHER_SCREEN_EVENT, {
      detail: { screenId, data: data ?? { screenId } },
    })
  );
}
