"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import useSmoothScroll from "@/library/hooks/useSmoothScroll";

interface Props {
  children: ReactNode;
}

/**
 * Turns on Lenis smooth scrolling for the marketing pages and makes every Motion animation
 * inside respect the visitor's reduced-motion setting.
 *
 * Hash links use `scroll={false}`, so when one leads to another page (e.g. `/#pricing` from
 * `/privacy`) this scrolls to the section once the new page is showing.
 */
const MotionShell = ({ children }: Props) => {
  const lenis = useSmoothScroll();
  const pathname = usePathname();

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (!target) return;

    if (lenis.current) {
      lenis.current.scrollTo(target, { immediate: true });
    } else {
      target.scrollIntoView();
    }
  }, [pathname, lenis]);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
};

export default MotionShell;
