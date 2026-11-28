import { after as nextAfter, NextResponse } from "next/server";
import { currentEmail } from "@/lib/auth";
import { notifyCover, photoCoverState, togglePhotoLike } from "@/lib/data";
import { rateLimit } from "@/lib/rate-limit";
import { refreshCafeList } from "@/lib/cafe-cache";

/** Like or unlike a cafe photo. Likes decide which photo becomes the cover. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "Sign in to like photos." }, { status: 401 });
  if (!(await rateLimit(`like:${email}`, 60))) {
    return NextResponse.json({ error: "Too many likes in a minute. Try again shortly." }, { status: 429 });
  }
  const id = (await params).id;
  const before = await photoCoverState(id);
  const likes = await togglePhotoLike(id, email);
  if (likes == null) return NextResponse.json({ error: "That photo is no longer available." }, { status: 404 });
  refreshCafeList(); // the cover may have changed
  // The like made this photo the cafe's cover: tell the person who took it (if they want to know).
  const after = await photoCoverState(id);
  if (before && after && !before.isCover && after.isCover && after.owner !== email) {
    const { owner, cafeId, cafeName } = after;
    nextAfter(() => notifyCover(owner, cafeId, cafeName).catch(() => {}));
  }
  return NextResponse.json({ ok: true, likes });
}