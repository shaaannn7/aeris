import { NextRequest, NextResponse } from "next/server";

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  maxEntries?: number;
}

export interface RateLimitCheck {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check: (key: string, now?: number) => RateLimitCheck;
  reset: () => void;
  size: () => number;
}

/** Creates a bounded in-memory sliding-window rate limiter keyed by client IP or ID. */
export function createRateLimiter({
  windowMs,
  maxRequests,
  maxEntries = 500,
}: RateLimiterOptions): RateLimiter {
  const hits = new Map<string, number[]>();

  const pruneStale = (now: number) => {
    const cutoff = now - windowMs;
    for (const [k, timestamps] of hits.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        hits.delete(k);
      } else if (fresh.length !== timestamps.length) {
        hits.set(k, fresh);
      }
    }
    while (hits.size >= maxEntries) {
      const oldestKey = hits.keys().next().value;
      if (!oldestKey) break;
      hits.delete(oldestKey);
    }
  };

  return {
    check(key: string, now = Date.now()): RateLimitCheck {
      const cutoff = now - windowMs;
      const existing = hits.get(key) || [];
      const active = existing.filter((ts) => ts > cutoff);

      if (active.length >= maxRequests) {
        const oldestActive = active[0] ?? now;
        const retryAfterSeconds = Math.max(1, Math.ceil((oldestActive + windowMs - now) / 1000));
        hits.set(key, active);
        return { allowed: false, remaining: 0, retryAfterSeconds };
      }

      if (!hits.has(key) && hits.size >= maxEntries) {
        pruneStale(now);
      }

      const updated = [...active, now];
      // Re-insert so insertion order reflects recency
      hits.delete(key);
      hits.set(key, updated);

      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - updated.length),
        retryAfterSeconds: 0,
      };
    },
    reset() {
      hits.clear();
    },
    size() {
      return hits.size;
    },
  };
}

/** Extracts a best-effort client IP string from NextRequest headers without throwing. */
export function getClientIp(req: Pick<NextRequest, "headers"> & { ip?: string }): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  if (req.ip) return req.ip;
  return "local-client";
}

/** Enforces a per-IP limit and returns a 429 JSON response when exceeded, or null if allowed. */
export function enforceIpRateLimit(
  limiter: RateLimiter,
  req: Pick<NextRequest, "headers"> & { ip?: string },
  friendlyMessage: string
): NextResponse | null {
  const status = limiter.check(getClientIp(req));
  if (status.allowed) return null;

  return NextResponse.json(
    {
      error: friendlyMessage,
      retryAfterSeconds: status.retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(status.retryAfterSeconds),
      },
    }
  );
}

/** Shared per-IP rate limiters (10 req/min) for GenAI endpoints. */
export const chatRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 10,
});

export const planRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 10,
});
