import Link from "next/link";
import { MapPinIcon, PlugIcon, SpeakerSimpleLowIcon, WifiHighIcon } from "@phosphor-icons/react/ssr";
import type { Cafe } from "@/lib/types";
import { areaName } from "@/lib/areas";
import { formatDistance } from "@/lib/format";
import CafePhoto from "./cafe-photo";
import { MiniScore, WorkScore } from "./score";

export default function CafeCard({ cafe, priority, href }: { cafe: Cafe; priority?: boolean; href?: string }) {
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
          <div className="mt-auto flex items-center gap-4">
            <MiniScore icon={<WifiHighIcon />} value={cafe.wifi_score} label="Wifi" />
            <MiniScore icon={<PlugIcon />} value={cafe.plugs_score} label="Plugs" />
            <MiniScore icon={<SpeakerSimpleLowIcon />} value={cafe.quiet_score} label="Quiet" />
          </div>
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
