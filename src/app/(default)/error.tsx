"use client";

import ErrorState from "@/components/ui/ErrorState";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorState
      title="This page didn't load"
      description="Please check your connection and try again."
      onRetry={reset}
    />
  );
}
