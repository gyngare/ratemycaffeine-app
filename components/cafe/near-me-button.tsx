"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CrosshairIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

/** Asks for the browser location and reloads the page sorted by distance. */
export default function NearMeButton({
  basePath = "/cafes",
  extra,
}: {
  basePath?: string;
  /** Query params to keep, for example check-in mode. */
  extra?: Record<string, string>;
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "denied" | "unsupported">("idle");

  function locate() {
    if (!("geolocation" in navigator)) return setState("unsupported");
    setState("busy");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const params = new URLSearchParams({ ...extra, lat: latitude.toFixed(5), lng: longitude.toFixed(5) });
        router.push(`${basePath}?${params}`);
        setState("idle");
      },
      () => setState("denied"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 }
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="outline" onClick={locate} disabled={state === "busy"}>
        <CrosshairIcon className="size-4" />
        {state === "busy" ? "Finding you" : "Near me"}
      </Button>
      {state === "denied" && (
        <p role="alert" className="caption-2 text-danger">
          Location is blocked. Allow it in your browser settings, or pick an area instead.
        </p>
      )}
      {state === "unsupported" && (
        <p role="alert" className="caption-2 text-danger">This browser cannot share your location. Pick an area instead.</p>
      )}
    </div>
  );
}
