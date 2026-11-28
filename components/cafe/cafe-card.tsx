import Link from "next/link";
import { MapPinIcon, PlugIcon, SpeakerSimpleLowIcon, WifiHighIcon } from "@phosphor-icons/react/ssr";
import type { Cafe } from "@/lib/types";
import { areaName } from "@/lib/areas";
import { formatDistance } from "@/lib/format";
import CafePhoto from "./cafe-photo";
import { MiniScore, WorkScore } from "./score";

export default function CafeCard({
  cafe,
  priority,
  href,
  compact,
}: {
  cafe: Cafe;
  priority?: boolean;
  href?: string;
  /** Row layout for the compact list view: more cafes per screen on a phone. */
  compact?: boolean;
}) {
  if (compact) return <CafeRow cafe={cafe} href={href} />;
  return (
    <li>
      <Link
        href={href ?? `/cafes/${cafe.id}`}
        className="group flex h-full flex-col rounded-3xl border border-line bg-surface-1 p-2 transition-[background-color,transform] duration-500 ease-base hover:-translate-y-1 hover:bg-surface-2 active:scale-[0.98]"
      >
        <div className="relative">
          <CafePhoto photoName={cafe.photo_name} alt={cafe.name} className="aspect-[4/3] rounded-2xl" priority={priority} />
          <div className="absolute top-2 right-2">
            <WorkScore value={cafe.wfc_score} />
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-3 p-3">
          <div>
            <h3 className="title-2 line-clamp-1">{cafe.name}</h3>
            <p className="mt-1 flex items-center gap-1 caption-2 text-muted">
              <MapPinIcon className="size-4" />
              {areaName(cafe.area)}
              {cafe.distance_m != null && <span> · {formatDistance(cafe.distance_m)}</span>}
            </p>
          </div>
          {cafe.checkin_count > 0 || cafe.wifi_score != null ? (
            <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2">
              <MiniScore icon={<WifiHighIcon />} value={cafe.wifi_score} label="Wifi" />
              <MiniScore icon={<PlugIcon />} value={cafe.plugs_score} label="Plugs" />
              <MiniScore icon={<SpeakerSimpleLowIcon />} value={cafe.quiet_score} label="Quiet" />
              {cafe.checkin_count > 0 && (
                <span className="ml-auto caption-5 text-subtle tabular-nums">
                  {cafe.checkin_count} {cafe.checkin_count === 1 ? "check in" : "check ins"}
                </span>
              )}
            </div>
          ) : (
            <p className="mt-auto caption-2 text-subtle">Not rated yet. Be the first to check in.</p>
          )}
        </div>
      </Link>
    </li>
  );
}

export function CafeCardSkeleton() {
  return (
    <li className="flex flex-col rounded-3xl border border-line bg-surface-1 p-2" aria-hidden>
      <div className="aspect-[4/3] animate-pulse rounded-2xl bg-surface-2" />
      <div className="flex flex-col gap-3 p-3">
        <div className="h-6 w-3/4 animate-pulse rounded-lg bg-surface-2" />
        <div className="h-4 w-1/3 animate-pulse rounded-lg bg-surface-2" />
        <div className="h-4 w-1/2 animate-pulse rounded-lg bg-surface-2" />
      </div>
    </li>
  );
}

/** Compact row: thumbnail, name, area and work score. About 3 times as many per screen as cards. */
function CafeRow({ cafe, href }: { cafe: Cafe; href?: string }) {
  return (
    <li>
      <Link
        href={href ?? `/cafes/${cafe.id}`}
        className="flex items-center gap-3 rounded-2xl border border-line bg-surface-1 p-2 pr-3 transition-[background-color,transform] duration-300 ease-base hover:bg-surface-2 active:scale-[0.98]"
      >
        <CafePhoto photoName={cafe.photo_name} alt={cafe.name} className="size-16 shrink-0 rounded-lg" sizes="64px" compact />
        <div className="min-w-0 flex-1">
          <h3 className="title-3 line-clamp-1">{cafe.name}</h3>
          <p className="mt-1 flex items-center gap-1 caption-5 text-muted">
            <MapPinIcon className="size-3.5 shrink-0" />
            <span className="line-clamp-1">
              {areaName(cafe.area)}
              {cafe.distance_m != null && ` · ${formatDistance(cafe.distance_m)}`}
              {cafe.checkin_count > 0 && ` · ${cafe.checkin_count} ${cafe.checkin_count === 1 ? "check in" : "check ins"}`}
            </span>
          </p>
        </div>
        <WorkScore value={cafe.wfc_score} />
      </Link>
    </li>
  );
}

export function CafeRowSkeleton() {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line bg-surface-1 p-2 pr-3" aria-hidden>
      <div className="size-16 shrink-0 animate-pulse rounded-lg bg-surface-2" />
      <div className="flex flex-1 flex-col gap-2">
        <div className="h-5 w-2/3 animate-pulse rounded-lg bg-surface-2" />
        <div className="h-3 w-1/3 animate-pulse rounded-md bg-surface-2" />
      </div>
    </li>
  );
}
