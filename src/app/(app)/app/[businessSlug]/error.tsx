"use client";

import ErrorState from "@/components/ui/ErrorState";

// Shown inside the dashboard frame when a business page fails to load.
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState onRetry={reset} />;
}
