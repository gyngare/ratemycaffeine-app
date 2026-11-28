"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { haptic } from "@/lib/haptics";

/**
 * Shares a 9:16 story card image. Uses the Web Share API with the image file on phones (so it can go
 * straight to an Instagram or TikTok story), then falls back to sharing just the link, then to
 * downloading the image or copying the link.
 *
 * iOS only allows the share sheet as a direct response to a tap. Building the image after the tap can
 * take long enough that iOS refuses, so the image is fetched as soon as the button scrolls into view.
 */
export default function ShareButton({
  cardUrl,
  fileName,
  shareText,
  shareUrl,
  label = "Share story card",
  variant = "secondary",
  compact = false,
}: {
  cardUrl: string;
  fileName: string;
  shareText: string;
  shareUrl: string;
  label?: string;
  variant?: "primary" | "secondary" | "outline";
  /** Icon only (the label becomes the accessible name), for tight rows on phones. */
  compact?: boolean;
}) {
  const [state, setState] = useState<"idle" | "busy" | "copied" | "error">("idle");
  const wrap = useRef<HTMLDivElement>(null);
  const card = useRef<Promise<File | null> | null>(null);

  const loadCard = () =>
    (card.current ??= fetch(cardUrl)
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => (b ? new File([b], fileName, { type: "image/png" }) : null))
      .catch(() => null));

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          void loadCard();
          io.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the card URL is fixed for this button
  }, [cardUrl]);

  async function share() {
    haptic("tap");
    const url = new URL(shareUrl, window.location.origin).toString();
    const text = `${shareText} ${url}`;
    setState("busy");
    try {
      const file = await loadCard();
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
      } else if (navigator.share) {
        await navigator.share({ text: shareText, url });
      } else if (file) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      } else {
        await navigator.clipboard.writeText(text);
        setState("copied");
        return;
      }
      setState("idle");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return setState("idle"); // closed the sheet
      // iOS may still refuse if the tap was too long ago: copying the link always works.
      try {
        await navigator.clipboard.writeText(text);
        setState("copied");
      } catch {
        setState("error");
      }
    }
  }

  return (
    <div ref={wrap} className="flex flex-col items-start gap-2">
      <Button
        variant={variant}
        size={compact ? "icon" : "md"}
        onClick={share}
        disabled={state === "busy"}
        aria-label={compact ? (state === "copied" ? "Link copied" : label) : undefined}
      >
        {state === "copied" ? <CheckIcon className="size-4" /> : <ShareNetworkIcon className="size-4" />}
        {!compact && (state === "busy" ? "Making card" : state === "copied" ? "Link copied" : label)}
      </Button>
      {state === "error" && (
        <p role="alert" className="caption-2 text-danger">
          Sharing did not work on this browser. Take a screenshot instead, or try again.
        </p>
      )}
    </div>
  );
}
