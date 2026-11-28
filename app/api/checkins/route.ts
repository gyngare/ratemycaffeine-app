import { NextResponse } from "next/server";
import { z } from "zod";
import { createCheckin, getCafe, userCheckins } from "@/lib/data";
import { currentEmail } from "@/lib/auth";
import { Answers, readCheckinRequest } from "@/lib/checkin-request";
import { rateLimit } from "@/lib/rate-limit";
import { refreshCafeList } from "@/lib/cafe-cache";

const Body = Answers.extend({ cafeId: z.string().min(1) });

const COOLDOWN_MS = 3 * 60 * 60 * 1000;

export async function POST(req: Request) {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "Sign in to check in." }, { status: 401 });
  if (!(await rateLimit(`checkin:${email}`, 10))) {
    return NextResponse.json({ error: "Too many check ins in a minute. Try again shortly." }, { status: 429 });
  }

  const body = await readCheckinRequest(req);
  if ("error" in body) return NextResponse.json({ error: body.error }, { status: 400 });
  const parsed = Body.safeParse(body.json);
  if (!parsed.success) return NextResponse.json({ error: "Some answers are missing. Pick a rating first." }, { status: 400 });
  const b = parsed.data;

  const cafe = await getCafe(b.cafeId);
  if (!cafe) return NextResponse.json({ error: "That cafe is no longer listed." }, { status: 404 });

  const recent = (await userCheckins(email)).find(
    (c) => c.cafe_id === cafe.id && Date.now() - new Date(c.created_at).getTime() < COOLDOWN_MS
  );
  if (recent) {
    return NextResponse.json(
      { error: `You already checked in at ${cafe.name} in the last 3 hours. You can edit that check in from your passport.` },
      { status: 409 }
    );
  }

  const { photoSaved, id } = await createCheckin({
    userEmail: email,
    cafeId: cafe.id,
    drinkId: b.drinkId ?? null,
    drinkName: b.drinkId ? null : (b.drinkName ?? null),
    drinkCategory: (b.drinkCategory as never) ?? null,
    rating: b.rating,
    wifiOk: b.wifiOk,
    plugsOk: b.plugsOk,
    quietOk: b.quietOk,
    photo: body.photo,
  });
  refreshCafeList();
  return NextResponse.json({ ok: true, id, cafeName: cafe.name, photoSaved });
}
