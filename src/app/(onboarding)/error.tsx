"use client";

import ErrorState from "@/components/ui/ErrorState";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState title="We couldn't load your setup" onRetry={reset} />;
}
