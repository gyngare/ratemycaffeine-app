import Link from "next/link";
import { AREAS } from "@/lib/areas";
import { cn } from "@/lib/utils";

/** Neighborhood filter as links, so it works without JavaScript and keeps a shareable URL. */
export default function AreaChips({
  basePath,
  active,
  extra = {},
}: {
  basePath: string;
  active?: string;
  extra?: Record<string, string | undefined>;
}) {
  const href = (area?: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
    if (area) p.set("area", area);
    const s = p.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const chip = "block shrink-0 rounded-full border px-3 py-2 title-4 whitespace-nowrap transition-colors duration-300 ease-base";
  return (
    <nav aria-label="Filter by area" className="-mx-4 overflow-x-auto px-4">
      <ul className="flex gap-2 pb-2">
        <li>
          <Link
            href={href()}
            aria-current={!active ? "page" : undefined}
            className={cn(chip, !active ? "border-fg bg-fg text-canvas" : "border-line text-muted hover:text-fg")}
          >
            All Jaksel
          </Link>
        </li>
        {AREAS.map((a) => (
          <li key={a.id}>
            <Link
              href={href(a.id)}
              aria-current={active === a.id ? "page" : undefined}
              className={cn(chip, active === a.id ? "border-fg bg-fg text-canvas" : "border-line text-muted hover:text-fg")}
            >
              {a.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
