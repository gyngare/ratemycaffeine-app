import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckIcon } from "@phosphor-icons/react/ssr";
import { currentEmail } from "@/lib/auth";
import BackLink from "@/components/site/back-link";
import SignInButton from "./sign-in-button";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const safeNext = (v: string | string[] | undefined) =>
  typeof v === "string" && v.startsWith("/") && !v.startsWith("//") ? v : "/cafes";

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNext((await searchParams).next);
  if (await currentEmail()) redirect(next);

  return (
    <div className="mx-auto grid min-h-dvh max-w-6xl gap-4 px-4 pt-28 pb-4 md:grid-cols-2 md:pt-32">
      <div className="flex flex-col justify-center rounded-3xl bg-surface-1 p-8 md:p-12">
        <BackLink href={next === "/cafes" ? "/" : next} label="Back" className="mb-8" />
        <h1 className="heading-4">Sign in to ratemycaffeine</h1>
        <p className="mt-3 body-3 text-muted">
          Browsing and voting work without an account. Signing in lets you:
        </p>
        <ul className="mt-6 flex flex-col gap-3">
          {[
            "Check in at cafes and improve their work scores",
            "Collect stamps for every neighborhood in your passport",
            "Claim your cafe page if you own one",
          ].map((t) => (
            <li key={t} className="flex items-start gap-3 body-6">
              <CheckIcon className="mt-0.5 size-4 shrink-0 text-accent" />
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-8">
          <SignInButton callbackUrl={next} />
        </div>
        <p className="mt-4 caption-5 text-subtle">
          We only use your name, email and profile photo from Google. By continuing you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-4 hover:text-fg">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-fg">
            privacy policy
          </Link>
          .
        </p>
      </div>
      <div className="relative hidden overflow-hidden rounded-3xl md:block">
        <Image src="/assets/login-bg.png" alt="" fill sizes="(min-width: 768px) 50vw, 1px" className="object-cover" />
      </div>
    </div>
  );
}
