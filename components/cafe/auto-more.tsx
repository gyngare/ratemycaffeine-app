"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * Infinite scroll for the cafes list. When the "Show more" button gets near the screen, the next page
 * loads on its own (the URL keeps ?show=, so back and refresh land in the same place). The link stays
 * as a plain fallback without JavaScript, and for keyboard users.
 */
export default function AutoMore({ href }: { href: string }) {
  const router = useRouter();
  const ref = useRef<HTMLAnchorElement>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setLoading(true);
        router.replace(href, { scroll: false });
      },
      { rootMargin: "800px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [href, router]);

  return (
    <Button asChild variant="secondary" size="lg" aria-busy={loading || undefined}>
      <Link ref={ref} href={href} scroll={false} replace data-keep-content>
        {loading ? "Loading more cafes" : "Show more cafes"}
      </Link>
    </Button>
  );
}
