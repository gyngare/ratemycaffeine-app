import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// A served battle pair is signed so votes can only be cast on pairs the server handed out.
const TTL_MS = 10 * 60 * 1000;
const used = new Map<string, number>(); // token -> expiry, per instance

function secret() {
  const s = process.env.NEXTAUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("NEXTAUTH_SECRET is required");
  return s ?? "dev-only-secret";
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function issueToken(a: string, b: string) {
  const payload = `${a}.${b}.${Date.now()}`;
  return `${payload}.${sign(payload)}`;
}

/** Valid, unexpired, unused, and for exactly these two drinks. Consumes the token. */
export function consumeToken(token: string, a: string, b: string) {
  const i = token.lastIndexOf(".");
  if (i < 0) return false;
  const payload = token.slice(0, i);
  const sig = Buffer.from(token.slice(i + 1));
  const expected = Buffer.from(sign(payload));
  if (sig.length !== expected.length || !timingSafeEqual(sig, expected)) return false;

  const [ta, tb, ts] = payload.split(".");
  const issued = Number(ts);
  if (!((ta === a && tb === b) || (ta === b && tb === a))) return false;
  if (!Number.isFinite(issued) || Date.now() - issued > TTL_MS) return false;

  const now = Date.now();
  for (const [k, exp] of used) if (exp < now) used.delete(k);
  if (used.has(token)) return false;
  used.set(token, issued + TTL_MS);
  return true;
}
