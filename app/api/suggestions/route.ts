import { NextResponse } from "next/server";
import { z } from "zod";
import { currentEmail } from "@/lib/auth";
import { createSuggestion } from "@/lib/data";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { AREAS } from "@/lib/areas";

const Body = z.object({
  name: z.string().trim().min(2).max(80),
  area: z.enum(AREAS.map((a) => a.id) as [string, ...string[]]).nullable().optional(),
  note: z.string().trim().max(300).nullable().optional(),
});

/** "Can't find your cafe?" A note for review; nothing is added to the list automatically. */
export async function POST(req: Request) {
  if (!(await rateLimit(`suggest:${clientIp(req)}`, 5))) {
    return NextResponse.json({ error: "Too many suggestions in a minute. Try again shortly." }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Add the cafe name, at least 2 characters." }, { status: 400 });
  await createSuggestion({
    name: parsed.data.name,
    area: parsed.data.area ?? null,
    note: parsed.data.note || null,
    email: await currentEmail(),
  });
  return NextResponse.json({ ok: true });
}