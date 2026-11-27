"use client";

import Image from "next/image";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";

export default function SignInButton({ callbackUrl }: { callbackUrl: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="lg"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        signIn("google", { callbackUrl });
      }}
    >
      <Image src="/assets/google.svg" alt="" width={20} height={20} />
      {busy ? "Opening Google" : "Continue with Google"}
    </Button>
  );
}
