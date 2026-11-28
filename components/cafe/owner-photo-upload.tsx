"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CameraIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { shrinkPhoto } from "@/lib/shrink-photo";

/** Shown only to the verified owner. Owner photos become the cover ahead of check-in photos. */
export default function OwnerPhotoUpload({ cafeId }: { cafeId: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "busy">("idle");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (input.current) input.current.value = "";
    if (!file) return;
    setState("busy");
    setMessage(null);
    try {
      const blob = await shrinkPhoto(file);
      const form = new FormData();
      form.set("photo", blob, "photo.jpg");
      const res = await fetch(`/api/cafes/${cafeId}/photos`, { method: "POST", body: form });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error ?? "Upload failed. Try again.");
      setMessage({ ok: true, text: "Photo added. It is now your cover." });
      router.refresh();
    } catch (err) {
      const offline = err instanceof TypeError || (typeof navigator !== "undefined" && !navigator.onLine);
      setMessage({
        ok: false,
        text: offline ? "No connection. Try again when you are back online." : err instanceof Error ? err.message : "Upload failed. Try again.",
      });
    } finally {
      setState("idle");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="outline" className="w-full" onClick={() => input.current?.click()} disabled={state === "busy"}>
        <CameraIcon className="size-4" />
        {state === "busy" ? "Uploading" : "Add an owner photo"}
      </Button>
      <input ref={input} type="file" accept="image/*" onChange={upload} className="sr-only" tabIndex={-1} aria-hidden />
      {message && (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "caption-2 text-muted" : "caption-2 text-danger"}>
          {message.text}
        </p>
      )}
    </div>
  );
}
