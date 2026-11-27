"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { CameraIcon, CheckCircleIcon, PlugIcon, SpeakerSimpleLowIcon, StarIcon, WifiHighIcon, XIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { CATEGORIES, type Category, type Drink } from "@/lib/types";
import { cn } from "@/lib/utils";

type Tri = boolean | null;

const MAX_SIDE = 1280;

/**
 * Shrink a photo in the browser before upload: longest side 1280 px, JPEG (story cards can only
 * embed JPEG and PNG). Re-encoding through a canvas also drops EXIF, including GPS location.
 */
async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  const jpeg = await encode("image/jpeg", 0.82);
  if (!jpeg) throw new Error("encode failed");
  return jpeg;
}

/** One setup question as a slim three way segmented control. */
function TriToggle({ label, icon, value, onChange }: { label: string; icon: React.ReactNode; value: Tri; onChange: (v: Tri) => void }) {
  const opts: { v: Tri; text: string }[] = [
    { v: true, text: "Yes" },
    { v: false, text: "No" },
    { v: null, text: "Not sure" },
  ];
  const id = useId();
  // A div group instead of fieldset/legend: legends ignore flex layout in most browsers.
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p id={id} className="flex items-center gap-3 title-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted [&_svg]:size-4" aria-hidden>
          {icon}
        </span>
        {label}
      </p>
      <div className="grid grid-cols-3 rounded-xl bg-surface-2 p-1 sm:w-72">
        {opts.map((o) => (
          <button
            key={String(o.v)}
            type="button"
            aria-pressed={value === o.v}
            onClick={() => onChange(o.v)}
            className={cn(
              "rounded-lg px-3 py-1.5 button-sm transition-colors duration-300 ease-base active:scale-[0.98]",
              value === o.v ? "bg-fg text-canvas" : "text-muted hover:text-fg"
            )}
          >
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A numbered block of the form, so each question reads as its own step. */
function Step({
  n,
  title,
  hint,
  optional,
  children,
}: {
  n: number;
  title: string;
  hint?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-line bg-surface-1 p-6 md:p-8">
      <header className="mb-6 flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line-strong caption-3 tabular-nums text-accent">
          {String(n).padStart(2, "0")}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-center gap-2 title-1">
            {title}
            {optional && <span className="rounded-full bg-surface-2 px-2 py-0.5 caption-4 text-muted">Optional</span>}
          </h2>
          {hint && <p className="mt-1 caption-2 text-muted">{hint}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

const RATING_WORDS = ["", "Not for work", "Meh", "Okay", "Good", "Great"];
/** Values of an existing check-in. When given, the form edits it instead of creating a new one. */
export type CheckinEdit = {
  id: string;
  rating: number;
  drinkId: string | null;
  wifiOk: Tri;
  plugsOk: Tri;
  quietOk: Tri;
  photoUrl: string | null;
};

export default function CheckinForm({
  cafeId,
  cafeName,
  drinks,
  edit,
}: {
  cafeId: string;
  cafeName: string;
  drinks: Drink[];
  edit?: CheckinEdit;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(edit?.rating ?? 0);
  const [drinkId, setDrinkId] = useState<string | null>(edit?.drinkId ?? null);
  const [other, setOther] = useState(false);
  const [drinkName, setDrinkName] = useState("");
  const [drinkCategory, setDrinkCategory] = useState<Category>("es-kopi-susu");
  const [wifiOk, setWifiOk] = useState<Tri>(edit?.wifiOk ?? null);
  const [plugsOk, setPlugsOk] = useState<Tri>(edit?.plugsOk ?? null);
  const [quietOk, setQuietOk] = useState<Tri>(edit?.quietOk ?? null);
  // When editing: the photo already saved, and whether the user chose to remove it.
  const [removeExisting, setRemoveExisting] = useState(false);
  const existingPhoto = edit?.photoUrl && !removeExisting ? edit.photoUrl : null;
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [photoSkipped, setPhotoSkipped] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<{ blob: Blob; preview: string } | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  function clearPhoto() {
    if (photo) URL.revokeObjectURL(photo.preview);
    setPhoto(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("That file is not a photo. Pick a JPG, PNG or WebP image.");
    setError(null);
    setPhotoBusy(true);
    try {
      const blob = await shrinkPhoto(file);
      if (photo) URL.revokeObjectURL(photo.preview);
      setPhoto({ blob, preview: URL.createObjectURL(blob) });
    } catch {
      setError("This photo format could not be read. Try a JPG or PNG.");
      if (fileInput.current) fileInput.current.value = "";
    } finally {
      setPhotoBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return setError("Pick a rating from 1 to 5 first.");
    if (other && drinkName.trim().length < 2) return setError("Type the drink name, or pick one from the list.");
    setError(null);
    setState("busy");
    const form = new FormData();
    form.set(
      "data",
      JSON.stringify({
        cafeId,
        rating,
        drinkId: other ? null : drinkId,
        drinkName: other ? drinkName.trim() : null,
        drinkCategory: other ? drinkCategory : null,
        wifiOk,
        plugsOk,
        quietOk,
        ...(edit ? { removePhoto: removeExisting && !photo } : {}),
      })
    );
    if (photo) form.set("photo", photo.blob, "photo.jpg");
    const res = await fetch(edit ? `/api/checkins/${edit.id}` : "/api/checkins", {
      method: edit ? "PATCH" : "POST",
      body: form,
    }).catch(() => null);
    if (res?.ok) {
      const body = await res.json().catch(() => null);
      if (edit) {
        const skipped = body?.photoSaved === false ? "&photo=skipped" : "";
        router.push(`/passport?updated=1${skipped}`);
        router.refresh();
        return;
      }
      setPhotoSkipped(body?.photoSaved === false);
      return setState("done");
    }
    const body = await res?.json().catch(() => null);
    setError(body?.error ?? (edit ? "Saving failed. Check your connection and try again." : "Check in failed. Check your connection and try again."));
    setState("idle");
  }

  if (state === "done") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center gap-4 rounded-3xl border border-line bg-surface-1 px-6 py-12 text-center"
      >
        <CheckCircleIcon className="size-12 text-accent" weight="fill" />
        <h2 className="heading-5">Checked in at {cafeName}</h2>
        <p className="max-w-sm body-6 text-muted">Your answers now count toward its work scores. A stamp was added to your passport.</p>
        {photoSkipped && (
          <p className="max-w-sm caption-2 text-subtle">Your photo could not be saved this time, but your check in was.</p>
        )}
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/battle">Vote in a battle</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/passport">See your passport</Link>
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Step n={1} title="Overall rating" hint="Rate it as a place to work, not just the coffee.">
        <fieldset>
          <legend className="sr-only">Rating</legend>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex gap-2" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} out of 5, ${RATING_WORDS[n].toLowerCase()}`}
                  onClick={() => setRating(n)}
                  className={cn(
                    "grid size-12 place-items-center rounded-xl border transition-[background-color,border-color,transform] duration-300 ease-base hover:bg-surface-3 active:scale-[0.98]",
                    n <= rating ? "border-accent/40 bg-surface-2" : "border-line bg-surface-2"
                  )}
                >
                  <StarIcon className={cn("size-6", n <= rating ? "text-accent" : "text-subtle")} weight={n <= rating ? "fill" : "regular"} />
                </button>
              ))}
            </div>
            <p className="title-3 text-muted" aria-live="polite">
              {rating ? RATING_WORDS[rating] : "Tap a star"}
            </p>
          </div>
        </fieldset>
      </Step>

      <Step n={2} title="Your work setup" hint="Three quick answers. They update the cafe scores right away.">
        <div className="flex flex-col divide-y divide-line">
          <div className="pb-4">
            <TriToggle label="Wifi worked well" icon={<WifiHighIcon />} value={wifiOk} onChange={setWifiOk} />
          </div>
          <div className="py-4">
            <TriToggle label="Found a free plug" icon={<PlugIcon />} value={plugsOk} onChange={setPlugsOk} />
          </div>
          <div className="pt-4">
            <TriToggle label="Quiet enough to focus" icon={<SpeakerSimpleLowIcon />} value={quietOk} onChange={setQuietOk} />
          </div>
        </div>
      </Step>

      <Step n={3} title="What did you order?" hint="Drinks you add here join the battles." optional>
        <fieldset>
          <legend className="sr-only">Drink</legend>
          <div className="flex flex-wrap gap-2">
            {drinks.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={!other && drinkId === d.id}
                onClick={() => {
                  setOther(false);
                  setDrinkId(drinkId === d.id ? null : d.id);
                }}
                className={cn(
                  "rounded-lg border px-3 py-2 button-sm transition-colors duration-300 ease-base active:scale-[0.98]",
                  !other && drinkId === d.id ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface-2 text-muted hover:text-fg"
                )}
              >
                {d.name}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={other}
              onClick={() => {
                setOther(!other);
                setDrinkId(null);
              }}
              className={cn(
                "rounded-lg border px-3 py-2 button-sm transition-colors duration-300 ease-base active:scale-[0.98]",
                other ? "border-accent bg-accent text-accent-fg" : "border-dashed border-line-strong text-muted hover:text-fg"
              )}
            >
              {drinks.length ? "Something else" : "Add the drink you ordered"}
            </button>
          </div>
          {other && (
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_200px]">
              <label className="flex flex-col gap-2">
                <span className="caption-1 text-muted">Drink name</span>
                <input
                  value={drinkName}
                  onChange={(e) => setDrinkName(e.target.value)}
                  maxLength={60}
                  required
                  placeholder="Es kopi susu aren"
                  className="rounded-xl border border-line-strong bg-surface-2 px-4 py-3 body-6 placeholder:text-subtle focus-visible:border-accent focus-visible:outline-none"
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="caption-1 text-muted">Type</span>
                <select
                  value={drinkCategory}
                  onChange={(e) => setDrinkCategory(e.target.value as Category)}
                  className="rounded-xl border border-line-strong bg-surface-2 px-4 py-3 body-6 focus-visible:border-accent focus-visible:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </fieldset>
      </Step>

      <Step n={4} title="Add a photo" hint="It can become the cafe's cover. Location data is removed before upload." optional>
        {photo || existingPhoto ? (
          <div className="relative w-full overflow-hidden rounded-2xl bg-surface-2 sm:max-w-sm">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview or already resized upload */}
            <img
              src={photo?.preview ?? existingPhoto!}
              alt={photo ? "Your photo, ready to upload" : "Your saved photo"}
              className="aspect-[4/3] w-full object-cover"
            />
            <button
              type="button"
              onClick={() => (photo ? clearPhoto() : setRemoveExisting(true))}
              aria-label="Remove photo"
              className="absolute top-3 right-3 grid size-8 place-items-center rounded-full bg-canvas/80 text-fg backdrop-blur transition-colors duration-300 ease-base hover:bg-canvas active:scale-[0.98]"
            >
              <XIcon className="size-4" />
            </button>
          </div>
        ) : (
          <label
            className={cn(
              "flex w-full cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-line-strong p-4 text-muted transition-colors duration-300 ease-base hover:bg-surface-2 hover:text-fg focus-within:border-accent sm:max-w-sm",
              photoBusy && "pointer-events-none opacity-60"
            )}
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-surface-2">
              <CameraIcon className="size-6" />
            </span>
            <span className="flex flex-col">
              <span className="button-sm text-fg">{photoBusy ? "Preparing photo" : "Take or choose a photo"}</span>
              <span className="caption-5">JPG, PNG or WebP</span>
            </span>
            <input ref={fileInput} type="file" accept="image/*" onChange={pickPhoto} className="sr-only" />
          </label>
        )}
      </Step>

      <div className="flex flex-col gap-4 rounded-3xl border border-line bg-surface-1 p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
        <div className="flex flex-col gap-1">
          {error ? (
            <p role="alert" className="caption-2 text-danger">
              {error}
            </p>
          ) : (
            <p className="caption-2 text-muted">
              {rating ? "Ready when you are." : "A rating is the only thing required."}
            </p>
          )}
        </div>
        <Button type="submit" size="lg" disabled={state === "busy" || photoBusy} className="w-full sm:w-auto">
          {state === "busy" ? "Saving" : edit ? "Save changes" : "Check in"}
        </Button>
      </div>
    </form>
  );
}