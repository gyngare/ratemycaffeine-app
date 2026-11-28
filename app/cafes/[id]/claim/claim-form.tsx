"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircleIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { CATEGORIES, type Category } from "@/lib/types";
import { cn } from "@/lib/utils";

type Row = { name: string; category: Category; price: string };
const field =
  "w-full rounded-full border bg-surface-2 px-4 py-3 body-input placeholder:text-subtle focus-visible:border-accent focus-visible:outline-none";

export default function ClaimForm({ cafeId, cafeName }: { cafeId: string; cafeName: string }) {
  const [ownerName, setOwnerName] = useState("");
  const [instagram, setInstagram] = useState("");
  const [rows, setRows] = useState<Row[]>([{ name: "", category: "es-kopi-susu", price: "" }]);
  const [confirm, setConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [serverError, setServerError] = useState<string | null>(null);

  const update = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  function validate() {
    const e: Record<string, string> = {};
    if (ownerName.trim().length < 2) e.ownerName = "Enter your full name.";
    if (instagram && !/^@?[A-Za-z0-9._]{1,30}$/.test(instagram.trim())) e.instagram = "Use letters, numbers, dots or underscores.";
    const filled = rows.filter((r) => r.name.trim());
    if (!filled.length) e.menu = "Add at least one drink.";
    rows.forEach((r, i) => {
      if (r.name.trim() && r.name.trim().length < 2) e[`name${i}`] = "Name is too short.";
      if (r.price && (!/^\d+$/.test(r.price) || Number(r.price) < 1000)) e[`price${i}`] = "Price in rupiah, like 28000.";
    });
    if (!confirm) e.confirm = "Confirm you own or manage this cafe.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setServerError(null);
    if (!validate()) return;
    setState("busy");
    const res = await fetch("/api/claims", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cafeId,
        ownerName: ownerName.trim(),
        instagram: instagram.trim() || null,
        menu: rows
          .filter((r) => r.name.trim())
          .map((r) => ({ name: r.name.trim(), category: r.category, price_idr: r.price ? Number(r.price) : null })),
        confirmOwner: true,
      }),
    }).catch(() => null);
    if (res?.ok) return setState("done");
    const body = await res?.json().catch(() => null);
    setServerError(body?.error ?? "Claim failed. Check your connection and try again.");
    setState("idle");
  }

  if (state === "done") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-line bg-surface-1 px-6 py-12 text-center">
        <CheckCircleIcon className="size-12 text-accent" weight="fill" />
        <h2 className="heading-5">Claim sent for {cafeName}</h2>
        <p className="max-w-sm body-6 text-muted">
          We will confirm you manage the cafe, usually through its Instagram. Your menu goes live once approved.
        </p>
        <Button asChild variant="secondary">
          <Link href={`/cafes/${cafeId}`}>Back to the cafe</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8 rounded-3xl border border-line bg-surface-1 p-6 md:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className="caption-1 text-muted">Your name</span>
          <input
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            required
            aria-invalid={!!errors.ownerName}
            className={cn(field, errors.ownerName ? "border-danger" : "border-line-strong")}
            placeholder="Full name"
          />
          {errors.ownerName && <span className="caption-2 text-danger">{errors.ownerName}</span>}
        </label>
        <label className="flex flex-col gap-2">
          <span className="caption-1 text-muted">Cafe Instagram (optional)</span>
          <input
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            aria-invalid={!!errors.instagram}
            className={cn(field, errors.instagram ? "border-danger" : "border-line-strong")}
            placeholder="@yourcafe"
          />
          {errors.instagram && <span className="caption-2 text-danger">{errors.instagram}</span>}
        </label>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 title-2">Drinks on your menu</legend>
        <p className="caption-2 text-muted">These join the drink battles once your claim is approved.</p>
        {rows.map((r, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[1fr_180px_140px_auto]">
            <input
              aria-label={`Drink ${i + 1} name`}
              value={r.name}
              onChange={(e) => update(i, { name: e.target.value })}
              maxLength={60}
              placeholder="Es kopi susu aren"
              className={cn(field, errors[`name${i}`] ? "border-danger" : "border-line-strong")}
            />
            <select
              aria-label={`Drink ${i + 1} type`}
              value={r.category}
              onChange={(e) => update(i, { category: e.target.value as Category })}
              className={cn(field, "border-line-strong")}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              aria-label={`Drink ${i + 1} price in rupiah`}
              value={r.price}
              onChange={(e) => update(i, { price: e.target.value.replace(/\D/g, "") })}
              inputMode="numeric"
              placeholder="28000"
              className={cn(field, errors[`price${i}`] ? "border-danger" : "border-line-strong")}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove drink ${i + 1}`}
              disabled={rows.length === 1}
              onClick={() => setRows(rows.filter((_, j) => j !== i))}
            >
              <TrashIcon className="size-4" />
            </Button>
            {(errors[`name${i}`] || errors[`price${i}`]) && (
              <span className="caption-2 text-danger sm:col-span-4">{errors[`name${i}`] ?? errors[`price${i}`]}</span>
            )}
          </div>
        ))}
        {errors.menu && <span className="caption-2 text-danger">{errors.menu}</span>}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          disabled={rows.length >= 40}
          onClick={() => setRows([...rows, { name: "", category: "latte", price: "" }])}
        >
          <PlusIcon className="size-4" /> Add drink
        </Button>
      </fieldset>

      <label className="flex items-start gap-3 body-6">
        <input
          type="checkbox"
          checked={confirm}
          onChange={(e) => setConfirm(e.target.checked)}
          className="mt-1 size-4 accent-[var(--color-accent)]"
        />
        <span>
          I own or manage {cafeName} and can prove it.
          {errors.confirm && <span className="block caption-2 text-danger">{errors.confirm}</span>}
        </span>
      </label>

      {serverError && (
        <p role="alert" className="caption-2 text-danger">
          {serverError}
        </p>
      )}

      <Button type="submit" size="lg" disabled={state === "busy"} className="w-full sm:w-fit">
        {state === "busy" ? "Sending" : "Send claim"}
      </Button>
    </form>
  );
}
