import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import SiteHeader from "@/components/site/site-header";
import SiteFooter from "@/components/site/site-footer";
import VisitNudge from "@/components/site/visit-nudge";
import TabBar from "@/components/site/tab-bar";
import Pwa from "@/components/site/pwa";
import PushAsk from "@/components/site/push-ask";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
// Only for the pixel loader label, so it is not preloaded.
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], weight: "600", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://ratemycaffeine.com"),
  title: {
    default: "Rate My Caffeine: work friendly cafes in Jakarta",
    template: "%s · Rate My Caffeine",
  },
  description:
    "Find Jakarta cafes with reliable wifi, free plugs and quiet tables, and vote on the best es kopi susu in Jakarta Selatan.",
  openGraph: {
    type: "website",
    siteName: "Rate My Caffeine",
    locale: "en_ID",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "RateMyCaffeine", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#181818",
  colorScheme: "dark",
  // Draw under the notch and home indicator; safe area utilities in globals.css keep content clear.
  viewportFit: "cover",
  // The on screen keyboard shrinks the layout instead of covering inputs and sticky bars.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geist.variable} ${geistMono.variable} flex min-h-dvh flex-col pb-[calc(4.5rem+var(--sab))] md:pb-0`}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-fg focus:px-3 focus:py-2 focus:button-sm focus:text-canvas"
        >
          Skip to content
        </a>
        <Providers>
          <SiteHeader />
          {/* Pushes every page below the status bar in the installed app, so the fixed header never covers it. */}
          <main id="main" className="flex-1 pt-[var(--sat)]">
            {children}
          </main>
          <SiteFooter />
          <VisitNudge />
          <Suspense fallback={null}>
            <TabBar />
          </Suspense>
          <Pwa />
          <PushAsk />
        </Providers>
        {/* Cookie free page view counts. Turn on Web Analytics in the Vercel dashboard. */}
        <Analytics />
      </body>
    </html>
  );
}
