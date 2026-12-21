import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import HeroRibbon from "./HeroRibbon";
import ProductPreview from "./ProductPreview";
import ScrollTilt from "./ScrollTilt";

const AUDIENCE = [
  "Supermarkets",
  "Provision stores",
  "Fashion & fabrics",
  "Phones & electronics",
  "Cosmetics",
  "Wholesalers",
  "Distributors",
];

const Hero = () => {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden">
      <div className="relative isolate">
        <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0 -z-10" />
        <div className="mx-auto max-w-6xl px-5 pb-6 pt-16 text-center sm:px-8 sm:pt-24">
          <Reveal y={32}>
            <h1
              id="hero-heading"
              className="mx-auto max-w-3xl font-display text-[2.5rem] lg:tracking-tighter tracking-tighter sm:text-6xl lg:text-[4.5rem]"
            >
              Run your business smarter. Know your <span className="font-display text-primary">numbers</span>.
            </h1>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="mx-auto mt-6 max-w-xl text-base text-muted-foreground sm:text-lg">
              Record sales, watch your stock, track who owes you and see what you really made, from your
              phone or laptop. Built for Nigerian shops and distributors.
            </p>
          </Reveal>
          <Reveal delay={0.24} className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Start your 14-day free trial
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-12 items-center rounded-full bg-secondary px-6 text-sm font-medium transition-colors hover:bg-secondary/70"
            >
              See pricing
            </Link>
          </Reveal>
          <Reveal delay={0.32} y={0}>
            <p className="mt-4 text-xs text-muted-foreground">No card needed. Cancel any time.</p>
          </Reveal>
        </div>
      </div>

      <div className="relative">
        <div className="absolute inset-x-0 top-0 h-[22rem] sm:h-[26rem]">
          <HeroRibbon />
        </div>
        <div className="relative mx-auto max-w-5xl px-5 pt-10 sm:px-8 sm:pt-10">
          <ScrollTilt>
            <ProductPreview />
          </ScrollTilt>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <p className="text-center text-sm text-muted-foreground">Made for the way you trade</p>
        <ul className="mt-5 flex flex-wrap justify-center gap-2">
          {AUDIENCE.map((item, index) => (
            <Reveal
              key={item}
              as="li"
              y={12}
              delay={index * 0.05}
              className="rounded-full border bg-card px-4 py-2 text-sm"
            >
              {item}
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Hero;
