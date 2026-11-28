import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteCheckin, updateCheckin } from "@/lib/data";
import { currentEmail } from "@/lib/auth";
import { Answers, readCheckinRequest } from "@/lib/checkin-request";
import { rateLimit } from "@/lib/rate-limit";
import { refreshCafeList } from "@/lib/cafe-cache";

type Ctx = { params: Promise<{ id: string }> };

const Edit = Answers.extend({ removePhoto: z.boolean().optional() });
const NOT_FOUND = { error: "That check in was not found in your passport." };

/** Edit your own check-in: answers, drink, and replace or remove the photo. */
export async function PATCH(req: Request, { params }: Ctx) {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "Sign in to edit your check ins." }, { status: 401 });
  if (!(await rateLimit(`checkin-edit:${email}`, 20))) {
    return NextResponse.json({ error: "Too many changes in a minute. Try again shortly." }, { status: 429 });
  }

  const body = await readCheckinRequest(req);
  if ("error" in body) return NextResponse.json({ error: body.error }, { status: 400 });
  const parsed = Edit.safeParse(body.json);
  if (!parsed.success) return NextResponse.json({ error: "Some answers are missing. Pick a rating first." }, { status: 400 });
  const b = parsed.data;

  const result = await updateCheckin((await params).id, email, {
    drinkId: b.drinkId ?? null,
    drinkName: b.drinkId ? null : (b.drinkName ?? null),
    drinkCategory: (b.drinkCategory as never) ?? null,
    rating: b.rating,
    wifiOk: b.wifiOk,
    plugsOk: b.plugsOk,
    quietOk: b.quietOk,
    photo: body.photo,
    removePhoto: b.removePhoto,
  });
  if (!result) return NextResponse.json(NOT_FOUND, { status: 404 });
  refreshCafeList();
  return NextResponse.json({ ok: true, ...result });
}

/** Delete your own check-in and its photo. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "Sign in to delete your check ins." }, { status: 401 });
  if (!(await rateLimit(`checkin-edit:${email}`, 20))) {
    return NextResponse.json({ error: "Too many changes in a minute. Try again shortly." }, { status: 429 });
  }
  const deleted = await deleteCheckin((await params).id, email);
  if (!deleted) return NextResponse.json(NOT_FOUND, { status: 404 });
  refreshCafeList();
  return NextResponse.json({ ok: true });
}
