import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { cardColors as C } from "./story-card";

// 1200x630 link previews for WhatsApp, X, Facebook and search results.
export const OG_SIZE = { width: 1200, height: 630 };

let logo: string | undefined;
async function logoData() {
  logo ??= `data:image/png;base64,${(await readFile(join(process.cwd(), "public/assets/logo.png"))).toString("base64")}`;
  return logo;
}

export async function ogImage({
  eyebrow,
  title,
  subtitle,
  photo,
  badge,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  photo?: string | null;
  badge?: string;
}) {
  const logoSrc = await logoData();
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: C.bg, color: C.fg, padding: 64, gap: 48 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={146} height={72} alt="" />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 26, color: C.accent, letterSpacing: 3, textTransform: "uppercase" }}>{eyebrow}</div>
            <div style={{ display: "flex", fontSize: 64, fontWeight: 700, lineHeight: 1.05, marginTop: 16 }}>{title}</div>
            {subtitle && <div style={{ display: "flex", fontSize: 30, color: C.muted, marginTop: 20 }}>{subtitle}</div>}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: C.muted }}>ratemycaffeine.com</div>
        </div>
        {(photo || badge) && (
          <div style={{ display: "flex", position: "relative", width: 420, height: 502, borderRadius: 40, overflow: "hidden", background: C.s2 }}>
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} width={420} height={502} alt="" style={{ objectFit: "cover" }} />
            )}
            {badge && (
              <div
                style={{
                  display: "flex",
                  position: "absolute",
                  top: 24,
                  right: 24,
                  background: C.bg,
                  color: C.accent,
                  fontSize: 40,
                  fontWeight: 700,
                  padding: "12px 24px",
                  borderRadius: 999,
                }}
              >
                {badge}
              </div>
            )}
          </div>
        )}
      </div>
    ),
    { ...OG_SIZE, headers: { "Cache-Control": "public, max-age=3600" } }
  );
}