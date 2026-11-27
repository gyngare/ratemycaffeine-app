import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { isStoredPhoto, photoUrl } from "./format";

// 9:16 story cards for Instagram and TikTok. Satori needs explicit flex on every multi-child div.
export const SIZE = { width: 1080, height: 1920 };
const C = { bg: "#181818", s1: "#1f1f1f", s2: "#272727", s3: "#313131", fg: "#ededed", muted: "#a3a3a3", accent: "#e8a65d" };

let logo: string | undefined;
async function logoData() {
  logo ??= `data:image/png;base64,${(await readFile(join(process.cwd(), "public/assets/logo.png"))).toString("base64")}`;
  return logo;
}

/** Cafe photo as a data URI, or null when unavailable. */
export async function photoData(photoName: string | null): Promise<string | null> {
  if (!photoName) return null;
  const key = process.env.GOOGLE_MAPS_API_KEY;
  // Our own check-in photos are free to fetch; Google photos are billed, so only with a key.
  const url = isStoredPhoto(photoName)
    ? photoUrl(photoName)
    : key
      ? `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=1080&key=${encodeURIComponent(key)}`
      : null;
  if (!url) return null;
  try {
    const res = await fetch(url, { next: { revalidate: 86400 } });
    if (!res.ok) return null;
    const type = res.headers.get("Content-Type") ?? "image/jpeg";
    // Satori embeds JPEG and PNG; anything else would break the card, so leave the photo out.
    if (!/^image\/(jpeg|png)/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function storyCard({
  eyebrow,
  headline,
  title,
  subtitle,
  photo,
  stats,
  footer,
  children,
}: {
  eyebrow: string;
  headline: string;
  title: string;
  subtitle?: string;
  photo?: string | null;
  stats?: { label: string; value: string }[];
  footer?: string;
  children?: ReactNode;
}) {
  const logoSrc = await logoData();
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: C.bg, color: C.fg, padding: 80 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={182} height={90} alt="" />
          <div style={{ display: "flex", fontSize: 32, color: C.muted }}>Jakarta Selatan</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 96 }}>
          <div style={{ display: "flex", fontSize: 36, color: C.accent, letterSpacing: 4, textTransform: "uppercase" }}>{eyebrow}</div>
          <div style={{ display: "flex", fontSize: 168, fontWeight: 700, lineHeight: 1, marginTop: 24, color: C.accent }}>{headline}</div>
        </div>

        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" width={920} height={560} style={{ marginTop: 64, borderRadius: 48, objectFit: "cover" }} />
        )}

        <div style={{ display: "flex", flexDirection: "column", marginTop: 64 }}>
          <div style={{ display: "flex", fontSize: 88, fontWeight: 700, lineHeight: 1.05 }}>{title}</div>
          {subtitle && <div style={{ display: "flex", fontSize: 44, color: C.muted, marginTop: 24 }}>{subtitle}</div>}
        </div>

        {stats && (
          <div style={{ display: "flex", gap: 24, marginTop: 56 }}>
            {stats.map((s) => (
              <div key={s.label} style={{ display: "flex", flexDirection: "column", flex: 1, background: C.s2, borderRadius: 32, padding: 32 }}>
                <div style={{ display: "flex", fontSize: 64, fontWeight: 700 }}>{s.value}</div>
                <div style={{ display: "flex", fontSize: 30, color: C.muted, marginTop: 8 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {children}

        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", alignItems: "center", fontSize: 36, color: C.muted }}>
          <div style={{ display: "flex" }}>{footer ?? "Vote and find work cafes at"}</div>
          <div style={{ display: "flex", color: C.fg, fontWeight: 700 }}>ratemycaffeine.com</div>
        </div>
      </div>
    ),
    { ...SIZE, headers: { "Cache-Control": "public, max-age=600" } }
  );
}

export const cardColors = C;
