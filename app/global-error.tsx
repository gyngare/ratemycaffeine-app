"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/** Last resort error page, used when the root layout itself fails. Reports to Sentry when enabled. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ background: "#181818", color: "#ededed", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
          <div>
            <h1 style={{ fontSize: 30, fontWeight: 600 }}>Something went wrong</h1>
            <p style={{ color: "#a3a3a3", marginTop: 12 }}>The page failed to load. Try again in a moment.</p>
            <button
              type="button"
              onClick={reset}
              style={{ marginTop: 24, padding: "8px 16px", borderRadius: 999, background: "#ededed", color: "#181818", fontWeight: 600 }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}