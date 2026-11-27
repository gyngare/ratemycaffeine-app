import Link from "next/link";
import { CATEGORIES } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function CategoryTabs({
  basePath,
  active,
  extra = {},
  include = CATEGORIES.filter((c) => c.id !== "other").map((c) => c.id),
}: {
  basePath: string;
  active: string;
  extra?: Record<string, string | undefined>;
  include?: readonly string[];
}) {
  const href = (id: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
    p.set("category", id);
    return `${basePath}?${p}`;
  };
  return (
    <nav aria-label="Drink category" className="-mx-4 overflow-x-auto px-4">
      <ul className="flex gap-2 pb-2">
        {CATEGORIES.filter((c) => include.includes(c.id)).map((c) => (
          <li key={c.id}>
            <Link
              href={href(c.id)}
              aria-current={active === c.id ? "page" : undefined}
              className={cn(
                "block shrink-0 rounded-full border px-3 py-2 title-4 whitespace-nowrap transition-colors duration-300 ease-base",
                active === c.id ? "border-accent bg-accent text-accent-fg" : "border-line text-muted hover:text-fg"
              )}
            >
              {c.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
