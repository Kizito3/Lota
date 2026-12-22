"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { MARKETING_NAV } from "@/constants";
import { cn } from "@/library/utils";
import MobileMenu from "./MobileMenu";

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
        setHidden(y > last && !document.getElementById("mobile-menu"));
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
        "group/header sticky top-0 z-40 bg-white transition-[translate,box-shadow] duration-300 motion-reduce:transition-none dark:bg-background",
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
            className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold whitespace-nowrap md:h-12 md:px-6 text-primary-foreground transition-colors group-has-[#mobile-menu]/header:invisible hover:bg-primary/90"
          >
            Try it free
          </Link>

          <MobileMenu />
        </div>
      </div>
    </header>
  );
};

export default SiteHeader;
