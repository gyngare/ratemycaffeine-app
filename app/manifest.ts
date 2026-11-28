import type { MetadataRoute } from "next";

/** Makes the site installable: home screen icon, full screen launch, shortcuts on long press. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Rate My Caffeine: work cafes in Jaksel",
    short_name: "RateMyCaffeine",
    description: "Find Jakarta Selatan cafes with good wifi, plugs and quiet tables, and vote on the best es kopi susu.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#181818",
    theme_color: "#181818",
    categories: ["food", "lifestyle", "travel"],
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Check in", url: "/cafes?checkin=1&source=shortcut", icons: [{ src: "/icons/192", sizes: "192x192" }] },
      { name: "Drink battle", url: "/battle?source=shortcut", icons: [{ src: "/icons/192", sizes: "192x192" }] },
      { name: "Leaderboard", url: "/leaderboard?source=shortcut", icons: [{ src: "/icons/192", sizes: "192x192" }] },
    ],
  };
}
