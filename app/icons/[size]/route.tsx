import { ImageResponse } from "next/og";
import { CUP, STEAM } from "@/components/site/pixel-loader";

/**
 * App icons drawn from the pixel coffee cup, so the home screen icon matches the loader.
 *   /icons/192, /icons/512           standard icons
 *   /icons/maskable-512              extra padding for Android's shaped masks
 *   /icons/apple                     180px for iOS
 *   /icons/badge                     72px single colour notification badge
 */
const SIZES: Record<string, { px: number; pad: number; badge?: boolean }> = {
  "192": { px: 192, pad: 0.16 },
  "512": { px: 512, pad: 0.16 },
  "maskable-512": { px: 512, pad: 0.28 },
  apple: { px: 180, pad: 0.16 },
  badge: { px: 72, pad: 0.08, badge: true },
};
const COLORS: Record<string, string> = { o: "#ededed", w: "#313131", h: "#737373", c: "#e8a65d", s: "#a3a3a3" };

export const dynamic = "force-static";
export function generateStaticParams() {
  return Object.keys(SIZES).map((size) => ({ size }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const spec = SIZES[(await params).size];
  if (!spec) return new Response(null, { status: 404 });
  const { px, pad, badge } = spec;
  const inner = Math.round(px * (1 - pad * 2));
  const rects = [
    ...STEAM.flat().map(([x, y]) => ({ x, y, fill: badge ? "#fff" : "#a3a3a3" })),
    ...CUP.flatMap((row, y) => [...row].map((ch, x) => (COLORS[ch] ? { x, y, fill: badge ? "#fff" : COLORS[ch] } : null))).filter(
      (r): r is { x: number; y: number; fill: string } => r !== null
    ),
  ];
  return new ImageResponse(
    (
      <div
        style={{
          width: px,
          height: px,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: badge ? "transparent" : "#131209",
        }}
      >
        <svg width={inner} height={inner} viewBox="0 0 16 16" shapeRendering="crispEdges">
          {rects.map((r) => (
            <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={1} height={1} fill={r.fill} />
          ))}
        </svg>
      </div>
    ),
    { width: px, height: px }
  );
}
