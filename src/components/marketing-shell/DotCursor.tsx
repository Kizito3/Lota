"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

const SPRING = { stiffness: 500, damping: 38, mass: 0.5 };

/**
 * A round dot that stands in for the mouse pointer on the public pages. It is white and blended
 * by difference, so it reads black on light sections and light on dark ones. Touch screens keep
 * their normal behaviour.
 */
const DotCursor = () => {
  const [active, setActive] = useState(false);
  const [overAction, setOverAction] = useState(false);
  const reducedMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, SPRING);
  const springY = useSpring(y, SPRING);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement;
    let inside = false;

    const move = (event: PointerEvent) => {
      x.set(event.clientX);
      y.set(event.clientY);
      // Appear where the pointer is, not fly in from where it last left.
      if (!inside) {
        springX.jump(event.clientX);
        springY.jump(event.clientY);
        inside = true;
        root.dataset.dotCursor = "";
        setActive(true);
      }
      setOverAction(!!(event.target as Element).closest("a, button, summary, label"));
    };
    const leave = () => {
      inside = false;
      delete root.dataset.dotCursor;
      setActive(false);
    };

    window.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
      delete root.dataset.dotCursor;
    };
  }, [x, y, springX, springY]);

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[100] mix-blend-difference print:hidden"
      style={{ x: reducedMotion ? x : springX, y: reducedMotion ? y : springY }}
    >
      <motion.span
        className="absolute -left-3 -top-3 block size-6 rounded-full bg-white"
        initial={false}
        // Over a link or button it grows and turns see-through, so the label stays readable.
        animate={{ scale: active ? (overAction ? 2 : 1) : 0, opacity: overAction ? 0.25 : 1 }}
        transition={{ duration: 0.18 }}
      />
    </motion.div>
  );
};

export default DotCursor;
