import type { MetadataRoute } from "next";
import { listCafes } from "@/lib/data";
import { AREAS } from "@/lib/areas";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ratemycaffeine.com";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cafes = await listCafes({ limit: 2000 });
  const now = new Date();
  return [
    { url: SITE, changeFrequency: "daily", priority: 1, lastModified: now },
    { url: `${SITE}/cafes`, changeFrequency: "daily", priority: 0.9, lastModified: now },
    ...AREAS.map((a) => ({ url: `${SITE}/cafes?area=${a.id}`, changeFrequency: "daily" as const, priority: 0.8 })),
    { url: `${SITE}/leaderboard`, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE}/battle`, changeFrequency: "weekly", priority: 0.5 },
    ...cafes.map((c) => ({ url: `${SITE}/cafes/${c.id}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    { url: `${SITE}/privacy`, changeFrequency: "yearly", priority: 0.1 },
    { url: `${SITE}/terms`, changeFrequency: "yearly", priority: 0.1 },
  ];
}