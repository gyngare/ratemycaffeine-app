import type { ReactNode } from "react";
import BackLink from "./back-link";
import { cn } from "@/lib/utils";

export default function PageHeader({
  eyebrow,
  title,
  description,
  back,
  narrow,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  /** Parent page, for secondary pages. Top level pages from the main nav leave this out. */
  back?: { href: string; label: string };
  /** Match pages whose content column is narrow (forms), so the header lines up with it. */
  narrow?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={cn("mx-auto px-4 pt-24 pb-6 md:pt-32 md:pb-8", narrow ? "max-w-3xl" : "max-w-6xl")}>
      {back && <BackLink href={back.href} label={back.label} className="mb-6" />}
      {eyebrow && <p className="mb-3 caption-3 tracking-wide text-accent uppercase">{eyebrow}</p>}
      <h1 className="max-w-[680px] heading-5 sm:heading-4 md:heading-3">{title}</h1>
      {description && <p className="mt-2 max-w-[680px] body-6 text-muted md:mt-3 md:body-3">{description}</p>}
      {children && <div className="mt-4 md:mt-6">{children}</div>}
    </div>
  );
}
