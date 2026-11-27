"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

/** Edit link and a two step delete for one check-in in the passport. No browser confirm dialogs. */
export default function CheckinActions({ id, cafeName }: { id: string; cafeName: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/checkins/${id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) {
      router.push("/passport?deleted=1");
      router.refresh();
      return;
    }
    const body = await res?.json().catch(() => null);
    setError(body?.error ?? "Delete failed. Check your connection and try again.");
    setBusy(false);
  }

  if (confirming) {
    return (
      <div className="flex flex-col items-end gap-2" role="group" aria-label={`Delete check in at ${cafeName}`}>
        <p className="caption-2 text-muted">Delete this check in and its photo?</p>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
            Cancel
          </Button>
          <Button size="sm" variant="secondary" onClick={remove} disabled={busy} className="text-danger">
            {busy ? "Deleting" : "Delete"}
          </Button>
        </div>
        {error && (
          <p role="alert" className="caption-2 text-danger">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex gap-1">
      <Button asChild size="icon" variant="ghost" aria-label={`Edit check in at ${cafeName}`}>
        <Link href={`/passport/${id}`}>
          <PencilSimpleIcon className="size-4" />
        </Link>
      </Button>
      <Button size="icon" variant="ghost" aria-label={`Delete check in at ${cafeName}`} onClick={() => setConfirming(true)}>
        <TrashIcon className="size-4" />
      </Button>
    </div>
  );
}
