"use client";

import { useState } from "react";
import { ShareNetworkIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

/**
 * Shares a 9:16 story card image. Uses the Web Share API with the image file on phones
 * (so it can go straight to an Instagram or TikTok story), and downloads it elsewhere.
 */
export default function ShareButton({
  cardUrl,
  fileName,
  shareText,
  shareUrl,
  label = "Share story card",
  variant = "secondary",
}: {
  cardUrl: string;
  fileName: string;
  shareText: string;
  shareUrl: string;
  label?: string;
  variant?: "primary" | "secondary" | "outline";
}) {
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");

  async function share() {
    setState("busy");
    try {
      const res = await fetch(cardUrl);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const file = new File([blob], fileName, { type: "image/png" });
      const url = new URL(shareUrl, window.location.origin).toString();

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${shareText} ${url}` });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(a.href);
      }
      setState("idle");
    } catch (e) {
      // Closing the share sheet is not an error.
      setState(e instanceof DOMException && e.name === "AbortError" ? "idle" : "error");
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button variant={variant} onClick={share} disabled={state === "busy"}>
        <ShareNetworkIcon className="size-4" />
        {state === "busy" ? "Making card" : label}
      </Button>
      {state === "error" && (
        <p role="alert" className="caption-2 text-danger">
          Could not make the card. Try again in a moment.
        </p>
      )}
    </div>
  );
}
