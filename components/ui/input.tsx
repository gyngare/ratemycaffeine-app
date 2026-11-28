import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "w-full min-w-0 rounded-full border border-line-strong bg-surface-1 px-4 py-3 body-input text-fg placeholder:text-subtle outline-none transition-colors duration-300 ease-base",
        "focus-visible:border-accent focus-visible:outline-none",
        "aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export { Input };
