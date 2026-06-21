import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { checkRateLimit, clearRateLimitBuckets } from "../security/rate-limiter";

describe("Token Bucket Rate Limiter", () => {
  beforeEach(() => {
    clearRateLimitBuckets();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should allow requests within limit", () => {
    const orgId = "org_starter";
    const limit = 5; // 5 reqs por minuto

    for (let i = 0; i < 5; i++) {
      const result = checkRateLimit(orgId, limit);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4 - i);
    }
  });

  it("should block requests when limit is exceeded", () => {
    const orgId = "org_starter";
    const limit = 3;

    // Consome todos os tokens
    for (let i = 0; i < 3; i++) {
      const result = checkRateLimit(orgId, limit);
      expect(result.allowed).toBe(true);
    }

    // Excede o limite
    const blockedResult = checkRateLimit(orgId, limit);
    expect(blockedResult.allowed).toBe(false);
    expect(blockedResult.remaining).toBe(0);
    expect(blockedResult.resetTime).toBeGreaterThan(Date.now());
  });

  it("should refill tokens over time", () => {
    const orgId = "org_professional";
    const limit = 60; // 60 por minuto = 1 por segundo

    // Consome todos os tokens
    for (let i = 0; i < 60; i++) {
      checkRateLimit(orgId, limit);
    }

    // O próximo deve ser bloqueado
    let result = checkRateLimit(orgId, limit);
    expect(result.allowed).toBe(false);

    // Avança o tempo em 2 segundos (deve gerar 2 tokens)
    vi.advanceTimersByTime(2000);

    // Deve permitir 2 requisições
    result = checkRateLimit(orgId, limit);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(1);

    result = checkRateLimit(orgId, limit);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(0);

    // A terceira deve ser bloqueada de novo
    result = checkRateLimit(orgId, limit);
    expect(result.allowed).toBe(false);
  });

  it("should isolate limits between organizations", () => {
    const org1 = "org_1";
    const org2 = "org_2";
    const limit = 2;

    // Consome todo o limite de org_1
    checkRateLimit(org1, limit);
    checkRateLimit(org1, limit);
    expect(checkRateLimit(org1, limit).allowed).toBe(false);

    // org_2 ainda deve estar liberada
    const org2Result = checkRateLimit(org2, limit);
    expect(org2Result.allowed).toBe(true);
    expect(org2Result.remaining).toBe(1);
  });

  it("should bypass rate limiting if limit is unlimited or zero", () => {
    const orgId = "org_enterprise";
    // Limite ilimitado
    for (let i = 0; i < 100; i++) {
      const result = checkRateLimit(orgId, 999999);
      expect(result.allowed).toBe(true);
    }
  });
});
