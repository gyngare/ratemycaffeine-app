import Image from "next/image";
import CafeCover from "./cafe-cover";
import { isStoredPhoto, photoUrl } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function CafePhoto({
  photoName,
  alt,
  className,
  sizes = "(min-width: 768px) 33vw, 100vw",
  priority,
  emptyHint,
  compact,
}: {
  photoName: string | null;
  /** The cafe name. Also drives the designed cover when there is no photo. */
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** Shown on the designed cover, for example a nudge to add the first photo. */
  emptyHint?: React.ReactNode;
  /** Thumbnail size: smaller monogram on the designed cover. */
  compact?: boolean;
}) {
  const src = photoUrl(photoName);
  return (
    <div className={cn("relative overflow-hidden bg-surface-2", className)}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          // Check-in photos are resized before upload; skipping the optimizer avoids image optimization quotas.
          unoptimized={isStoredPhoto(photoName)}
          className="object-cover"
        />
      ) : (
        <CafeCover name={alt} compact={compact}>
          {emptyHint}
        </CafeCover>
      )}
    </div>
  );
}
