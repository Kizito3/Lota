import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";

const FinalCta = () => {
  return (
    <section aria-labelledby="cta-heading" className="mx-auto max-w-6xl px-5 pb-20 sm:px-8 sm:pb-28">
      <Reveal
        y={40}
        className="grain relative overflow-hidden rounded-[2rem] bg-grain-emerald px-6 py-16 text-center text-primary-foreground sm:px-12 sm:py-24"
      >
        <h2 id="cta-heading" className="mx-auto max-w-3xl font-display text-4xl leading-[1.05] sm:text-6xl">
          Stop guessing. Start <em className="italic text-gold">knowing</em>.
        </h2>
        <p className="mx-auto mt-5 max-w-lg text-primary-foreground/80 sm:text-lg">
          Set up your business in a few minutes and see today&apos;s sales, stock and debts in one place.
        </p>
        <Link
          href="/register"
          className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-primary-foreground px-6 text-sm font-medium text-primary transition-colors hover:bg-primary-foreground/90"
        >
          Start your 14-day free trial
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Reveal>
    </section>
  );
};

export default FinalCta;
