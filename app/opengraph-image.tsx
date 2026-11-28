import { ogImage, OG_SIZE } from "@/lib/og-image";

export const alt = "Rate My Caffeine: work friendly cafes in Jakarta Selatan";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    eyebrow: "Jakarta Selatan",
    title: "Find a cafe you can actually work from",
    subtitle: "Wifi, plug and noise scores from people who checked in, plus drink battles.",
  });
}