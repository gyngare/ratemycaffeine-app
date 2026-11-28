import Image from "next/image";
import Link from "next/link";
import { NAV } from "./nav";

export default function SiteFooter() {
  return (
    <footer className="mx-auto mt-24 w-full max-w-6xl px-4 pb-10">
      <div className="flex flex-col gap-8 rounded-3xl bg-surface-1 p-8 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-3">
          <Image src="/assets/logo.png" alt="ratemycaffeine" width={91} height={45} />
          <p className="max-w-xs caption-2 text-muted">
            Work friendly cafes and the drinks worth ordering, starting in Jakarta Selatan.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex items-center tap body-5 text-muted transition-colors duration-300 ease-base hover:text-fg">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="mt-6 text-center caption-5 text-subtle">
        Cafe listings &copy;{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" data-tap-exempt className="underline-offset-4 hover:text-fg hover:underline">
          OpenStreetMap contributors
        </a>
        . Work scores come from check ins.
      </p>
      <p className="mt-2 flex justify-center gap-4 caption-5 text-subtle">
        <Link href="/privacy" className="inline-flex items-center justify-center tap transition-colors duration-300 ease-base hover:text-fg">
          Privacy
        </Link>
        <Link href="/terms" className="inline-flex items-center justify-center tap transition-colors duration-300 ease-base hover:text-fg">
          Terms
        </Link>
      </p>
    </footer>
  );
}
