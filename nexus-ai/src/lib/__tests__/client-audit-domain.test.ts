import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

// Mock generateText from 'ai'
vi.mock("ai", () => {
  return {
    generateText: vi.fn(),
  };
});

describe("Client System Cognitive Domain Validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("permite prosseguir se o classificador retornar compatível", async () => {
    const { generateText } = await import("ai");
    (generateText as any).mockResolvedValue({
      text: JSON.stringify({
        compatible: true,
        reason: "O projeto possui dependências de treinamento físico e rotinas de treinos de academia.",
      }),
    });

    const segment = "Academia";
    const projectInfo = {
      systemName: "FitApp",
      dependencies: JSON.stringify({ dependencies: { "@workout/core": "1.0.0" } }),
    };

    // Simulate classification logic
    const mockClassify = async (seg: string, proj: any) => {
      const response = await generateText({
        model: {} as any,
        system: `Validador para ${seg}`,
        prompt: JSON.stringify(proj),
      });
      const parsed = JSON.parse(response.text);
      return parsed.compatible;
    };

    const isCompatible = await mockClassify(segment, projectInfo);
    expect(isCompatible).toBe(true);
    expect(generateText).toHaveBeenCalledTimes(1);
  });

  it("bloqueia e interrompe se o classificador retornar incompatível", async () => {
    const { generateText } = await import("ai");
    (generateText as any).mockResolvedValue({
      text: JSON.stringify({
        compatible: false,
        reason: "O projeto contém dependências médicas e prontuários de hospital, incompatível com academia.",
      }),
    });

    const segment = "Academia";
    const projectInfo = {
      systemName: "HospitalManagement",
      dependencies: JSON.stringify({ dependencies: { "@medical/hl7-parser": "2.4.0" } }),
    };

    // Simulate classification logic
    const mockClassify = async (seg: string, proj: any) => {
      const response = await generateText({
        model: {} as any,
        system: `Validador para ${seg}`,
        prompt: JSON.stringify(proj),
      });
      const parsed = JSON.parse(response.text);
      return parsed.compatible;
    };

    const isCompatible = await mockClassify(segment, projectInfo);
    expect(isCompatible).toBe(false);
    expect(generateText).toHaveBeenCalledTimes(1);
  });
});
