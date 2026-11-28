import { NextResponse } from "next/server";
import { z } from "zod";
import { createClaim, getCafe } from "@/lib/data";
import { currentEmail } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { CATEGORIES, type MenuItem } from "@/lib/types";

const Body = z.object({
  cafeId: z.string().min(1),
  ownerName: z.string().trim().min(2).max(80),
  instagram: z
    .string()
    .trim()
    .regex(/^@?[A-Za-z0-9._]{1,30}$/)
    .nullable(),
  menu: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(60),
        category: z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]]),
        price_idr: z.number().int().min(1000).max(1_000_000).nullable(),
      })
    )
    .min(1)
    .max(40),
  confirmOwner: z.literal(true),
});

export async function POST(req: Request) {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "Sign in to claim a cafe." }, { status: 401 });
  if (!(await rateLimit(`claim:${email}`, 5))) {
    return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Some fields are invalid. Check the highlighted rows." }, { status: 400 });
  }
  const b = parsed.data;
  const cafe = await getCafe(b.cafeId);
  if (!cafe) return NextResponse.json({ error: "That cafe is no longer listed." }, { status: 404 });
  if (cafe.claimed_by) return NextResponse.json({ error: "This cafe is already managed by its owner." }, { status: 409 });

  await createClaim({
    cafeId: cafe.id,
    userEmail: email,
    ownerName: b.ownerName,
    instagram: b.instagram ? `@${b.instagram.replace(/^@/, "")}` : null,
    menu: b.menu as MenuItem[],
  });
  return NextResponse.json({ ok: true });
}
