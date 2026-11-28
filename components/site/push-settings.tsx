"use client";

import { useEffect, useState } from "react";
import { BellRingingIcon, BellSlashIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { pushSupported, pushTopics, turnOffPush, turnOnPush, type Topic } from "@/lib/push-client";
import { isIos, isStandalone } from "./pwa";
import { cn } from "@/lib/utils";

const OPTIONS: { id: Topic; label: string; hint: string }[] = [
  { id: "streak", label: "Streak reminder", hint: "Friday evening, only if your streak is about to end" },
  { id: "weekly", label: "Weekly top drink", hint: "Monday: the drink that won the most battles" },
  { id: "photo", label: "Your photo became a cover", hint: "When people like your photo enough" },
];

/** Reminder settings in the passport: on or off, and which kinds. Easy to mute, no dark patterns. */
export default function PushSettings() {
  const [status, setStatus] = useState<"loading" | "unsupported" | "install" | "off" | "on" | "blocked">("loading");
  const [topics, setTopics] = useState<Topic[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!pushSupported()) return alive && setStatus(isIos() && !isStandalone() ? "install" : "unsupported");
      if (Notification.permission === "denied") return alive && setStatus("blocked");
      const r = await pushTopics();
      if (!alive) return;
      setTopics(r.topics);
      setStatus(r.subscribed ? "on" : "off");
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function toggle(t: Topic) {
    const next = topics.includes(t) ? topics.filter((x) => x !== t) : [...topics, t];
    setTopics(next);
    await pushTopics(next);
  }

  if (status === "loading" || status === "unsupported") return null;

  return (
    <section aria-labelledby="reminders-heading" className="flex flex-col gap-3 rounded-3xl border border-line bg-surface-1 p-6">
      <h2 id="reminders-heading" className="flex items-center gap-2 title-2">
        {status === "on" ? <BellRingingIcon className="size-5 text-accent" weight="fill" /> : <BellSlashIcon className="size-5 text-muted" />}
        Reminders
      </h2>
      {status === "install" && (
        <p className="body-6 text-muted">On iPhone, add ratemycaffeine to your home screen first (Share, then Add to Home Screen), then turn reminders on here.</p>
      )}
      {status === "blocked" && <p className="body-6 text-muted">Notifications are blocked for this site. Allow them in your browser settings to use reminders.</p>}
      {status === "off" && (
        <>
          <p className="body-6 text-muted">At most two a week. You choose which ones.</p>
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const r = await turnOnPush();
              setBusy(false);
              if (r === "on") {
                setStatus("on");
                setTopics(["streak", "weekly", "photo"]);
              } else if (r === "denied") setStatus("blocked");
            }}
          >
            {busy ? "Turning on" : "Turn on reminders"}
          </Button>
        </>
      )}
      {status === "on" && (
        <>
          <ul className="flex flex-col gap-2">
            {OPTIONS.map((o) => {
              const on = topics.includes(o.id);
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => toggle(o.id)}
                    className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-surface-2 px-4 py-2 text-left active:scale-[0.98]"
                  >
                    <span className="flex-1">
                      <span className="block title-4">{o.label}</span>
                      <span className="block caption-5 text-muted">{o.hint}</span>
                    </span>
                    <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 ease-base", on ? "bg-accent" : "bg-surface-3")} aria-hidden>
                      <span className={cn("absolute top-1 left-1 size-5 rounded-full bg-fg transition-transform duration-300 ease-base", on && "translate-x-5")} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Button
            variant="ghost"
            onClick={async () => {
              await turnOffPush();
              setStatus("off");
            }}
          >
            Turn all reminders off
          </Button>
        </>
      )}
    </section>
  );
}
