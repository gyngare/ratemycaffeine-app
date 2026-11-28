import { NextResponse } from "next/server";
import { currentEmail } from "@/lib/auth";
import { getCafe, toggleSaved } from "@/lib/data";
import { rateLimit } from "@/lib/rate-limit";

/** Save or unsave a cafe to the signed in user's list. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "Sign in to save cafes." }, { status: 401 });
  if (!(await rateLimit(`save:${email}`, 30))) {
    return NextResponse.json({ error: "Too many changes in a minute. Try again shortly." }, { status: 429 });
  }
  const cafe = await getCafe((await params).id);
  if (!cafe) return NextResponse.json({ error: "That cafe is no longer listed." }, { status: 404 });
  const saved = await toggleSaved(cafe.id, email);
  return NextResponse.json({ ok: true, saved });
}