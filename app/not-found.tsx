import Link from "next/link";
import { CoffeeIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-6xl flex-col items-center justify-center gap-4 px-4 pt-32 text-center">
      <CoffeeIcon className="size-12 text-accent" weight="duotone" />
      <h1 className="heading-4">This cup is empty</h1>
      <p className="max-w-[480px] body-3 text-muted">
        The page you opened does not exist or the cafe was removed from the list.
      </p>
      <div className="mt-4 flex gap-3">
        <Button asChild>
          <Link href="/cafes">Browse cafes</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </div>
  );
}
