import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "./redis";

/**
 * Fixed window rate limit. Uses Upstash Redis when configured, so the limit holds across all
 * serverless instances; otherwise an in-memory map per instance (fine for local dev).
 */
const memory = new Map<string, { count: number; start: number }>();
const limiters = new Map<string, Ratelimit>();

function memoryLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const b = memory.get(key);
  if (!b || now - b.start > windowMs) {
    memory.set(key, { count: 1, start: now });
    return true;
  }
  if (b.count >= max) return false;
  b.count += 1;
  return true;
}

export async function rateLimit(key: string, max = 30, windowMs = 60_000): Promise<boolean> {
  const r = redis();
  if (!r) return memoryLimit(key, max, windowMs);
  const id = `${max}:${windowMs}`;
  let limiter = limiters.get(id);
  if (!limiter) {
    limiter = new Ratelimit({ redis: r, limiter: Ratelimit.fixedWindow(max, `${windowMs} ms`), prefix: "rl" });
    limiters.set(id, limiter);
  }
  try {
    return (await limiter.limit(key)).success;
  } catch (e) {
    // Never lock people out because Redis is unreachable.
    console.error("rate limit check failed, allowing request", e);
    return memoryLimit(key, max, windowMs);
  }
}

export const clientIp = (req: Request) =>
  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";