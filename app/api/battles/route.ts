import { NextResponse } from "next/server";
import { z } from "zod";
import { recordBattle } from "@/lib/data";
import { currentEmail } from "@/lib/auth";
import { consumeToken } from "@/lib/battle-token";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const Body = z.object({
  a: z.string().min(1),
  b: z.string().min(1),
  winner: z.string().min(1),
  token: z.string().min(1),
  /** Anonymous per browser id, for streak reminders. Optional. */
  device: z.string().uuid().optional(),
});

export async function POST(req: Request) {
  if (!(await rateLimit(`battle:${clientIp(req)}`, 40))) {
    return NextResponse.json({ error: "Too many votes in a minute. Take a sip and try again." }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid vote." }, { status: 400 });
  const { a, b, winner, token, device } = parsed.data;
  if (a === b || (winner !== a && winner !== b)) return NextResponse.json({ error: "Invalid vote." }, { status: 400 });
  if (!(await consumeToken(token, a, b))) {
    return NextResponse.json({ error: "This matchup expired. Here is a fresh one." }, { status: 409 });
  }
  await recordBattle(a, b, winner, await currentEmail(), device ?? null);
  return NextResponse.json({ ok: true });
}
