"use client";

import { Button } from "@/components/ui/button";

export default function RetryButton() {
  return (
    <Button size="lg" onClick={() => location.reload()}>
      Try again
    </Button>
  );
}
