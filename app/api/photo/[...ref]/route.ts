import { NextResponse } from "next/server";

// Proxies Google Places (New) photos so the API key stays on the server.
export async function GET(_req: Request, { params }: { params: Promise<{ ref: string[] }> }) {
  const name = (await params).ref.join("/");
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!/^places\/[\w-]+\/photos\/[\w-]+$/.test(name) || !key) {
    return new NextResponse(null, { status: 404 });
  }
  const res = await fetch(
    `https://places.googleapis.com/v1/${name}/media?maxWidthPx=800&key=${encodeURIComponent(key)}`,
    { next: { revalidate: 86400 } }
  );
  if (!res.ok || !res.body) return new NextResponse(null, { status: 404 });
  return new NextResponse(res.body, {
    headers: {
      "Content-Type": res.headers.get("Content-Type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
