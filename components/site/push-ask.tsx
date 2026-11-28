"use client";

import { useEffect, useState } from "react";
import { BellRingingIcon, ExportIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { turnOnPush } from "@/lib/push-client";
import { isIos, isStandalone } from "./pwa";

/**
 * The opt in sheet for reminders. Opens only when askForPushLater() fires after a good moment.
 * On iPhone, web push only works from the home screen app, so it explains that first.
 */
export default function PushAsk() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "on" | "denied" | "failed">("idle");

  useEffect(() => {
    const onAsk = () => {
      setState("idle");
      setOpen(true);
    };
    window.addEventListener("rmc:push-ask", onAsk);
    return () => window.removeEventListener("rmc:push-ask", onAsk);
  }, []);

  const needsInstall = isIos() && !isStandalone();

  async function enable() {
    setState("busy");
    const r = await turnOnPush();
    setState(r);
    if (r === "on") setTimeout(() => setOpen(false), 1200);
  }

  return (
    <Sheet
      open={open}
      onClose={() => setOpen(false)}
      title="Want a nudge before your streak ends?"
      description="At most two a week: a Friday reminder if your streak is about to end, and Monday's top drink. Change it any time in your passport."
    >
      {needsInstall ? (
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 body-6">
            <ExportIcon className="size-5 shrink-0 text-accent" />
            On iPhone, reminders work once ratemycaffeine is on your home screen: Share, then Add to Home Screen.
          </p>
          <Button size="lg" className="w-full" onClick={() => setOpen(false)}>
            Got it
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {state === "on" && (
            <p role="status" className="caption-2 text-accent">
              Reminders are on.
            </p>
          )}
          {state === "denied" && (
            <p role="alert" className="caption-2 text-danger">
              Notifications are blocked for this site. Allow them in your browser settings to get reminders.
            </p>
          )}
          {state === "failed" && (
            <p role="alert" className="caption-2 text-danger">
              Could not turn on reminders. Try again later from your passport.
            </p>
          )}
          <Button size="lg" className="w-full" onClick={enable} disabled={state === "busy" || state === "on"} data-autofocus>
            <BellRingingIcon className="size-5" /> {state === "busy" ? "Turning on" : "Turn on reminders"}
          </Button>
          <Button size="lg" variant="ghost" className="w-full" onClick={() => setOpen(false)}>
            Not now
          </Button>
        </div>
      )}
    </Sheet>
  );
}
