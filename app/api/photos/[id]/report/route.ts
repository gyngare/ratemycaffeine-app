import { NextResponse } from "next/server";
import { z } from "zod";
import { currentEmail } from "@/lib/auth";
import { reportPhoto } from "@/lib/data";
import { rateLimit } from "@/lib/rate-limit";
import { refreshCafeList } from "@/lib/cafe-cache";

const Body = z.object({ reason: z.enum(["inappropriate", "not-this-cafe", "personal-info", "other"]).optional() });

/** Report a photo. Three reports from different people hide it until reviewed. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "Sign in to report photos." }, { status: 401 });
  if (!(await rateLimit(`report:${email}`, 10))) {
    return NextResponse.json({ error: "Too many reports in a minute. Try again shortly." }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  const result = await reportPhoto((await params).id, email, parsed.success ? (parsed.data.reason ?? null) : null);
  if (result == null) return NextResponse.json({ error: "That photo is no longer available." }, { status: 404 });
  refreshCafeList(); // a hidden photo can change the cover
  return NextResponse.json({ ok: true, alreadyReported: !result });
}