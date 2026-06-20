import { describe, expect, it } from "vitest";
import {
  parseDualChannelResponse,
  prepareTextForSpeech,
  resolveSpeechText,
} from "@/lib/voice/speech-preprocessor";

describe("prepareTextForSpeech", () => {
  it("remove headers markdown e converte em título falado", () => {
    expect(prepareTextForSpeech("### Recomendações")).toBe("Recomendações.");
  });

  it("converte listas em frases com ordinais", () => {
    const input = "### Recomendações\n- Abrir agenda\n- Verificar vendas";
    expect(prepareTextForSpeech(input)).toBe(
      "Recomendações. Primeiro, abrir agenda. Segundo, verificar vendas."
    );
  });

  it("normaliza markdown colado sem quebras de linha", () => {
    const input = "### Recomendações- Abrir agenda- Verificar vendas";
    expect(prepareTextForSpeech(input)).toBe(
      "Recomendações. Primeiro, abrir agenda. Segundo, verificar vendas."
    );
  });

  it("remove negrito, itálico e asteriscos", () => {
    expect(prepareTextForSpeech("**Importante**: *atenção*")).toBe("Importante: atenção.");
  });

  it("remove links markdown mantendo o texto", () => {
    expect(prepareTextForSpeech("Veja [a agenda](/agenda) agora.")).toBe("Veja a agenda agora.");
  });
});

describe("parseDualChannelResponse", () => {
  it("extrai canais UI e voz", () => {
    const raw = `<<<NEXUS_UI>>>
### Recomendações
- Item 1
<<<NEXUS_VOICE>>>
Tenho duas recomendações para você. A primeira é abrir a agenda.
<<<NEXUS_END>>>`;

    const parsed = parseDualChannelResponse(raw);
    expect(parsed.hasDualChannel).toBe(true);
    expect(parsed.ui).toContain("### Recomendações");
    expect(parsed.voice).toContain("Tenho duas recomendações");
  });

  it("retorna texto bruto quando não há delimitadores", () => {
    const parsed = parseDualChannelResponse("Resposta simples.");
    expect(parsed.hasDualChannel).toBe(false);
    expect(parsed.ui).toBe("Resposta simples.");
    expect(parsed.voice).toBeNull();
  });
});

describe("resolveSpeechText", () => {
  it("usa canal de voz quando disponível", () => {
    const raw = `<<<NEXUS_UI>>>
### Título
<<<NEXUS_VOICE>>>
Fala natural aqui.
<<<NEXUS_END>>>`;

    const resolved = resolveSpeechText(raw);
    expect(resolved.displayText).toContain("### Título");
    expect(resolved.speechText).toBe("Fala natural aqui.");
  });

  it("aplica preprocessador como fallback", () => {
    const resolved = resolveSpeechText("### Alerta\n- Verificar sistema");
    expect(resolved.displayText).toBe("### Alerta\n- Verificar sistema");
    expect(resolved.speechText).toBe("Alerta. Verificar sistema.");
  });
});
