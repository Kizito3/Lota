"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";

const ELEMENTS = {
  div: motion.div,
  li: motion.li,
  article: motion.article,
};

interface Props {
  children: ReactNode;
  /** The element to render. Use `li` inside lists so the markup stays valid. */
  as?: keyof typeof ELEMENTS;
  className?: string;
  /** Seconds to wait once in view, for staggering siblings. */
  delay?: number;
  /** How far the element rises as it appears, in pixels. */
  y?: number;
}

/** Fades and lifts its content into place the first time it scrolls into view. */
const Reveal = ({ children, as = "div", className, delay = 0, y = 24 }: Props) => {
  const Element = ELEMENTS[as];

  return (
    <Element
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Element>
  );
};

export default Reveal;
