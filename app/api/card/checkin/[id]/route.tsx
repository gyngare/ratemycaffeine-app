import { NextResponse } from "next/server";
import { currentEmail } from "@/lib/auth";
import { getCafe, getOwnCheckin } from "@/lib/data";
import { areaName } from "@/lib/areas";
import { STORED_PHOTO_PREFIX } from "@/lib/format";
import { photoData, storyCard } from "@/lib/story-card";

const answer = (v: boolean | null) => (v == null ? "Not sure" : v ? "Yes" : "No");

/** Story card for your own check-in: "Today I worked from X". Only the author can render it. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const email = await currentEmail();
  if (!email) return NextResponse.json({ error: "Sign in to share your check in." }, { status: 401 });
  const checkin = await getOwnCheckin((await params).id, email);
  if (!checkin) return NextResponse.json({ error: "Check in not found" }, { status: 404 });
  const cafe = await getCafe(checkin.cafe_id);
  const photo = checkin.photo_path ? `${STORED_PHOTO_PREFIX}${checkin.photo_path}` : (cafe?.photo_name ?? null);

  return storyCard({
    eyebrow: `Today's work spot · ${areaName(checkin.area)}`,
    headline: `${checkin.rating}/5`,
    title: checkin.cafe_name,
    subtitle: "Rated on ratemycaffeine",
    photo: await photoData(photo),
    stats: [
      { label: "wifi worked", value: answer(checkin.wifi_ok) },
      { label: "free plug", value: answer(checkin.plugs_ok) },
      { label: "quiet enough", value: answer(checkin.quiet_ok) },
    ],
    footer: "Find your next work cafe at",
  });
}