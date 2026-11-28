"use client";

import { MotionConfig } from "motion/react";
import { SessionProvider } from "next-auth/react";
import { PendingNavProvider } from "@/components/site/pending-nav";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <MotionConfig reducedMotion="user">
        <PendingNavProvider>{children}</PendingNavProvider>
      </MotionConfig>
    </SessionProvider>
  );
}
