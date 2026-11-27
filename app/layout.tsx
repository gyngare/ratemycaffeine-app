import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import SiteHeader from "@/components/site/site-header";
import SiteFooter from "@/components/site/site-footer";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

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
};

export const viewport: Viewport = {
  themeColor: "#181818",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geist.variable} flex min-h-dvh flex-col`}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-fg focus:px-3 focus:py-2 focus:button-sm focus:text-canvas"
        >
          Skip to content
        </a>
        <Providers>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
