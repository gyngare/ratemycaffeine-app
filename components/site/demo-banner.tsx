import { InfoIcon } from "@phosphor-icons/react/ssr";
import { usingDemoData } from "@/lib/data";

/** Shown only in local dev when Supabase is not configured. */
export default function DemoBanner() {
  if (!usingDemoData()) return null;
  return (
    <div className="mx-auto max-w-6xl px-4">
      <p className="flex items-center gap-2 rounded-2xl border border-line bg-surface-1 px-4 py-3 caption-2 text-muted">
        <InfoIcon className="size-4 shrink-0 text-accent" />
        Demo data. Add Supabase keys to .env.local and run the seed and scoring scripts to see real Jaksel cafes.
      </p>
    </div>
  );
}
