"use client";

import Link from "next/link";
import { ArrowLeft, MapPinOff } from "lucide-react";

const NotFound = () => {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-kola-cream px-5 text-kola-char dark:bg-kola-char dark:text-kola-cream">
      <section className="w-full max-w-sm text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-kola-coral/10 text-kola-coral">
          <MapPinOff size={36} strokeWidth={2.2} />
        </div>

        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-kola-coral">
          404
        </p>

        <h1 className="text-3xl font-bold tracking-tight">
          This point does not exist
        </h1>

        <p className="mt-3 text-sm leading-6 text-kola-char/65 dark:text-kola-cream/65">
          The page you are trying to visit is not available, may have been
          moved, or the link is incorrect.
        </p>

        <Link
          href="/"
          className="mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-kola-coral px-5 text-sm font-semibold text-white shadow-lg shadow-kola-coral/20 transition active:scale-[0.98]"
        >
          <ArrowLeft size={18} />
          Back to Home
        </Link>
      </section>
    </main>
  );
};

export default NotFound;
