export const formatIdr = (v: number | null | undefined) =>
  v == null ? null : `Rp${Math.round(v / 1000)}k`;

export const formatDistance = (m: number) =>
  m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;

/** Supabase Storage bucket for check-in photos (see supabase/migrations/0002_checkin_photos.sql). */
export const PHOTO_BUCKET = "checkin-photos";
/** cafes.photo_name values with this prefix point at our own storage instead of Google. */
export const STORED_PHOTO_PREFIX = "sb:";

export const isStoredPhoto = (photoName: string | null | undefined) => !!photoName?.startsWith(STORED_PHOTO_PREFIX);

/**
 * Public URL for a cafe photo. Our own photos come straight from Supabase Storage (already resized,
 * no Google cost). Anything else is a Google Places photo name, served through /api/photo.
 */
export function photoUrl(photoName: string | null | undefined): string | null {
  if (!photoName) return null;
  if (isStoredPhoto(photoName)) {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return base ? `${base}/storage/v1/object/public/${PHOTO_BUCKET}/${photoName.slice(STORED_PHOTO_PREFIX.length)}` : null;
  }
  return `/api/photo/${photoName}`;
}
