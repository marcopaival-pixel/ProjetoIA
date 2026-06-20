import { describe, expect, it } from "vitest";
import { buildWakeWordList, containsWakeWord, stripWakeWords } from "@/lib/voice/wake-word-utils";

describe("wake-word-utils", () => {
  it("detecta wake words com variações fonéticas", () => {
    const words = buildWakeWordList("assistente");
    expect(containsWakeWord("ei assistente me ajuda", words)).toBe(true);
    expect(containsWakeWord("athenas qual a agenda", words)).toBe(true);
  });

  it("remove wake word do comando transcrito", () => {
    const words = buildWakeWordList("assistente");
    expect(stripWakeWords("Athenas, qual é minha agenda?", words)).toBe("qual é minha agenda?");
    expect(stripWakeWords("athenas abrir agenda", words)).toBe("abrir agenda");
  });
});
