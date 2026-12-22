import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/ui/Logo";

export const metadata: Metadata = { title: "Page not found | LOTA" };

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 bg-background px-5 text-center text-foreground">
      <Logo />
      <section className="max-w-sm">
        <p className="mb-3 text-sm font-semibold tracking-[0.25em] text-primary uppercase">404</p>
        <h1 className="font-display text-4xl">We can&apos;t find that page</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          It may have been moved or removed, or the link may be wrong.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to home
        </Link>
      </section>
    </main>
  );
}
