"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircleIcon, PlusIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { AREAS } from "@/lib/areas";

/** "Can't find your cafe?" A note for review. Nothing is added to the list automatically. */
export default function SuggestCafe({ defaultName }: { defaultName?: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaultName ?? "");
  const [area, setArea] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Add the cafe name, at least 2 characters.");
    setError(null);
    setState("busy");
    const res = await fetch("/api/suggestions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), area: area || null, note: note.trim() || null }),
    }).catch(() => null);
    if (res?.ok) return setState("done");
    const body = await res?.json().catch(() => null);
    setError(body?.error ?? "Sending failed. Check your connection and try again.");
    setState("idle");
  }

  if (state === "done") {
    return (
      <p role="status" className="flex items-center gap-2 rounded-2xl border border-line bg-surface-1 px-4 py-3 caption-2 text-muted">
        <CheckCircleIcon className="size-4 shrink-0 text-accent" weight="fill" />
        Thanks. We will check {name.trim() || "it"} and add it if it is a good fit.
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-surface-1">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left"
      >
        <span>
          <span className="block title-4">Can&apos;t find your cafe?</span>
          <span className="block caption-5 text-muted">Tell us and we will look into adding it.</span>
        </span>
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-full bg-surface-3 transition-transform duration-500 ease-base ${open ? "rotate-45" : ""}`}
          aria-hidden
        >
          <PlusIcon className="size-4" weight="bold" />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.form
            onSubmit={submit}
            noValidate
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-3 px-4 pb-4 sm:grid-cols-[1fr_200px]"
          >
            <label className="flex flex-col gap-2">
              <span className="caption-1 text-muted">Cafe name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                required
                placeholder="Kopi Tetangga Senopati"
                className="rounded-xl border border-line-strong bg-surface-2 px-4 py-3 body-input placeholder:text-subtle focus-visible:border-accent focus-visible:outline-none"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="caption-1 text-muted">Area</span>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="rounded-xl border border-line-strong bg-surface-2 px-4 py-3 body-input focus-visible:border-accent focus-visible:outline-none"
              >
                <option value="">Not sure</option>
                {AREAS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2 sm:col-span-2">
              <span className="caption-1 text-muted">Anything that helps us find it (optional)</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
                placeholder="Street name, Instagram handle or a Google Maps link"
                className="rounded-xl border border-line-strong bg-surface-2 px-4 py-3 body-input placeholder:text-subtle focus-visible:border-accent focus-visible:outline-none"
              />
            </label>
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              {error ? (
                <p role="alert" className="caption-2 text-danger">
                  {error}
                </p>
              ) : (
                <span />
              )}
              <Button type="submit" disabled={state === "busy"}>
                {state === "busy" ? "Sending" : "Send suggestion"}
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
