type TokenBucket = {
  tokens: number;
  lastRefill: number;
};

const buckets = new Map<string, TokenBucket>();

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetTime: number;
};

/**
 * Verifica o rate limit de uma organização usando o algoritmo Token Bucket.
 * 
 * @param orgId ID da organização
 * @param limitPerMinute Limite máximo de requisições por minuto
 */
export function checkRateLimit(orgId: string, limitPerMinute: number): RateLimitResult {
  if (limitPerMinute <= 0 || limitPerMinute >= 999999) {
    return { allowed: true, remaining: limitPerMinute, resetTime: 0 };
  }

  const now = Date.now();
  const bucketKey = `${orgId}`;
  let bucket = buckets.get(bucketKey);

  const refillRate = limitPerMinute / 60000; // tokens por milissegundo

  if (!bucket) {
    bucket = {
      tokens: limitPerMinute,
      lastRefill: now,
    };
    buckets.set(bucketKey, bucket);
  } else {
    const elapsed = now - bucket.lastRefill;
    const tokensToAdd = elapsed * refillRate;
    bucket.tokens = Math.min(limitPerMinute, bucket.tokens + tokensToAdd);
    bucket.lastRefill = now;
  }

  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    const remaining = Math.floor(bucket.tokens);
    const resetTime = Math.ceil((limitPerMinute - bucket.tokens) / refillRate);
    return {
      allowed: true,
      remaining,
      resetTime: now + resetTime,
    };
  } else {
    const remaining = 0;
    const timeToWait = Math.ceil((1 - bucket.tokens) / refillRate);
    return {
      allowed: false,
      remaining,
      resetTime: now + timeToWait,
    };
  }
}

/**
 * Limpa todos os buckets ativos (útil em testes unitários).
 */
export function clearRateLimitBuckets() {
  buckets.clear();
}
