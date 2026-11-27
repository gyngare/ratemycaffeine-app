import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { userCheckins } from "@/lib/data";
import { passportSummary } from "@/lib/passport";
import { cardColors as C, storyCard } from "@/lib/story-card";

export async function GET() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const p = passportSummary(await userCheckins(email));

  return storyCard({
    eyebrow: "My cafe passport",
    headline: `${p.areasVisited}/${p.stamps.length}`,
    title: p.persona,
    subtitle: `${p.total} check ins at ${p.cafesVisited} cafes`,
    footer: "Start your passport at",
    children: (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, marginTop: 56 }}>
        {p.stamps.map((s) => (
          <div
            key={s.id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 293,
              height: 120,
              borderRadius: 32,
              fontSize: 34,
              background: s.visits ? C.s2 : "transparent",
              border: `3px ${s.visits ? "solid" : "dashed"} ${s.visits ? C.accent : C.s3}`,
              color: s.visits ? C.fg : C.muted,
            }}
          >
            {s.name}
          </div>
        ))}
      </div>
    ),
  });
}
