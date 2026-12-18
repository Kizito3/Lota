"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { MARKETING_NAV } from "@/constants";
import { cn } from "@/library/utils";

/** Ignore movements smaller than this, so a trembling trackpad does not make the bar flicker. */
const SCROLL_STEP = 6;
/** Near the top of the page the bar always shows. */
const ALWAYS_SHOWN_WITHIN = 80;

const linkClass = "text-sm whitespace-nowrap text-foreground/70 transition-colors hover:text-foreground lg:text-sm";

/** The public header: slides away on the way down the page and comes back on the way up. */
const SiteHeader = () => {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      setScrolled(y > 0);
      if (y <= ALWAYS_SHOWN_WITHIN) {
        setHidden(false);
      } else if (Math.abs(y - last) < SCROLL_STEP) {
        return;
      } else {
        // Stays put while the small-screen menu is open.
        setHidden(y > last && !document.querySelector("header details[open]"));
      }
      last = y;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      // Tabbing into a hidden bar brings it back.
      onFocus={() => setHidden(false)}
      className={cn(
        "sticky top-0 z-40 bg-white transition-[translate,box-shadow] duration-300 motion-reduce:transition-none dark:bg-background",
        hidden && "-translate-y-full",
        // No shadow at the top of the page, or while hidden, when its edge would still show.
        scrolled && !hidden && "shadow-[0_6px_24px_-8px_rgb(0_0_0/0.14)]",
      )}
    >
      <div className="mx-auto flex h-20 max-w-6xl items-center gap-6 px-5 sm:px-8">
        <Logo />

        <nav aria-label="Main" className="mx-auto hidden items-center gap-5 md:flex lg:gap-9">
          {MARKETING_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              scroll={false}
              className={linkClass}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/login" className={linkClass}>
            Sign in
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link
            href="/register"
            className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold whitespace-nowrap md:h-12 md:px-6 text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try it free
          </Link>

          {/* Small screens: a native disclosure keeps the menu usable without JavaScript. */}
          <details className="group relative md:hidden">
            <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-full hover:bg-secondary [&::-webkit-details-marker]:hidden">
              <Menu className="size-5" aria-hidden="true" />
              <span className="sr-only">Menu</span>
            </summary>
            <nav
              aria-label="Mobile"
              className="absolute right-0 top-11 grid w-56 gap-1 rounded-2xl border bg-card p-2 shadow-lg"
            >
              {MARKETING_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  scroll={false}
                  className="rounded-lg px-3 py-2.5 text-sm hover:bg-secondary"
                >
                  {item.label}
                </Link>
              ))}
              <Link href="/login" className="rounded-lg px-3 py-2.5 text-sm hover:bg-secondary">
                Sign in
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
};

export default SiteHeader;
