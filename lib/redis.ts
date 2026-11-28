import "server-only";
import { Redis } from "@upstash/redis";

/**
 * Shared Redis for rate limits and one-time tokens, so they hold across every serverless
 * instance. Works with Upstash env names or the Vercel KV/Upstash integration names.
 * Null when not configured (local dev): callers fall back to in-memory state.
 */
let client: Redis | null | undefined;
export function redis(): Redis | null {
  if (client !== undefined) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  client = url && token ? new Redis({ url, token }) : null;
  return client;
}