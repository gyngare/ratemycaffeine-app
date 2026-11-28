import { NextResponse } from "next/server";
import { currentEmail } from "@/lib/auth";
import { readCheckinRequest } from "@/lib/checkin-request";
import { addOwnerPhoto } from "@/lib/data";
import { rateLimit } from "@/lib/rate-limit";
import { refreshCafeList } from "@/lib/cafe-cache";

/** Owner photo upload. Owner photos outrank check-in photos for the cover. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "Sign in to add photos." }, { status: 401 });
  if (!(await rateLimit(`owner-photo:${email}`, 10))) {
    return NextResponse.json({ error: "Too many uploads in a minute. Try again shortly." }, { status: 429 });
  }
  const body = await readCheckinRequest(req);
  if ("error" in body) return NextResponse.json({ error: body.error }, { status: 400 });
  if (!body.photo) return NextResponse.json({ error: "Pick a photo first." }, { status: 400 });
  const result = await addOwnerPhoto((await params).id, email, body.photo);
  if (result === "forbidden") {
    return NextResponse.json({ error: "Only the verified owner of this cafe can add owner photos." }, { status: 403 });
  }
  if (result === "failed") return NextResponse.json({ error: "Upload failed. Try again in a moment." }, { status: 500 });
  refreshCafeList();
  return NextResponse.json({ ok: true });
}