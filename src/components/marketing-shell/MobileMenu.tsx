"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { Menu, X } from "lucide-react";
import { MARKETING_NAV } from "@/constants";
import { cn } from "@/library/utils";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const LIST_VARIANTS: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.15 } },
};

const ITEM_VARIANTS: Variants = {
  hidden: { opacity: 0, x: 24 },
  show: { opacity: 1, x: 0, transition: { duration: 0.4, ease: EASE_OUT } },
};

const ITEMS = [...MARKETING_NAV, { label: "Sign in", href: "/login" }];

/** Small screens: a panel that slides in from the right and fills the page below the header. */
const MobileMenu = () => {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const close = () => setIsOpen(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    // The panel does not exist from this width up, so it must not leave the page locked.
    const wide = window.matchMedia("(min-width: 48rem)");

    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    wide.addEventListener("change", close);

    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
      wide.removeEventListener("change", close);
    };
  }, [isOpen]);

  const close = () => setIsOpen(false);
  const Icon = isOpen ? X : Menu;

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
        aria-label={isOpen ? "Close menu" : "Open menu"}
        onClick={() => setIsOpen((open) => !open)}
        className="grid size-11 cursor-pointer place-items-center rounded-md text-primary"
      >
        <Icon className="size-7" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="mobile-menu"
            data-lenis-prevent
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="fixed inset-x-0 top-20 bottom-0 overflow-y-auto border-t bg-white px-5 pt-6 pb-10 sm:px-8 dark:bg-background"
          >
            <nav aria-label="Mobile">
              <motion.ul variants={LIST_VARIANTS} initial="hidden" animate="show" className="grid gap-1">
                {ITEMS.map((item) => {
                  const isActive = item.href === pathname;
                  return (
                    <motion.li key={item.href} variants={ITEM_VARIANTS}>
                      <Link
                        href={item.href}
                        scroll={item.href.includes("#") ? false : undefined}
                        onClick={close}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "block border-l-3 py-4 text-base transition-colors",
                          isActive
                            ? "border-primary bg-accent pl-4 font-medium text-accent-foreground"
                            : "border-transparent pl-2 text-foreground/70 hover:text-foreground",
                        )}
                      >
                        {item.label}
                      </Link>
                    </motion.li>
                  );
                })}
              </motion.ul>
            </nav>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.45 }}
            >
              <Link
                href="/register"
                onClick={close}
                className="mt-8 flex h-12 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Try it free
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MobileMenu;
