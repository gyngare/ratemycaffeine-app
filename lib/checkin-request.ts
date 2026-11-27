import "server-only";
import { z } from "zod";
import { CATEGORIES } from "./types";

/** Answers shared by creating and editing a check-in. */
export const Answers = z.object({
  rating: z.number().int().min(1).max(5),
  drinkId: z.string().min(1).nullable().optional(),
  drinkName: z.string().trim().min(2).max(60).nullable().optional(),
  drinkCategory: z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]]).nullable().optional(),
  wifiOk: z.boolean().nullable(),
  plugsOk: z.boolean().nullable(),
  quietOk: z.boolean().nullable(),
});

export type Photo = { bytes: Uint8Array; type: "image/webp" | "image/jpeg" };

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

/** Trust the bytes, not the declared type: WebP starts with RIFF....WEBP, JPEG with FF D8 FF. */
function sniff(b: Uint8Array): Photo["type"] | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b.length > 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  return null;
}

/** Accepts multipart (answers in a "data" field plus an optional "photo") or plain JSON. */
export async function readCheckinRequest(req: Request): Promise<{ json: unknown; photo: Photo | null } | { error: string }> {
  if (!req.headers.get("content-type")?.includes("multipart/form-data")) {
    return { json: await req.json().catch(() => null), photo: null };
  }
  const form = await req.formData().catch(() => null);
  if (!form) return { error: "The upload did not arrive. Try again." };
  const data = form.get("data");
  let json: unknown = null;
  try {
    json = typeof data === "string" ? JSON.parse(data) : null;
  } catch {}
  const file = form.get("photo");
  if (!(file instanceof Blob) || file.size === 0) return { json, photo: null };
  if (file.size > MAX_PHOTO_BYTES) return { error: "That photo is over 2 MB. Pick a smaller one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type) return { error: "That photo format is not supported. Use a JPG, PNG or WebP image." };
  return { json, photo: { bytes, type } };
}
