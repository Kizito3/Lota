"use client";

import { useEffect, useRef, RefObject } from "react";
import Lenis from "lenis";

type UseSmoothScrollOptions = {
  enabled?: boolean;
  wrapper?: RefObject<HTMLElement | null>;
};

/**
 * Smooth (eased) scrolling with Lenis. In-page anchor links (`/#pricing`) glide to their target and
 * stop short of the sticky header using the page's CSS `scroll-padding-top`. Give those links
 * `scroll={false}` so Next.js does not jump to the target at the same time.
 * Does nothing for visitors who ask their system for reduced motion.
 *
 * Returns a ref to the running Lenis instance (null while disabled).
 */
const useSmoothScroll = ({
  enabled = true,
  wrapper,
}: UseSmoothScrollOptions = {}): RefObject<Lenis | null> => {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wrapper: wrapper?.current ?? window,
      anchors: true,
    });
    lenisRef.current = lenis;

    let frameId: number;

    const animate = (time: number) => {
      lenis.raf(time);
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [enabled, wrapper]);

  return lenisRef;
};

export default useSmoothScroll;
