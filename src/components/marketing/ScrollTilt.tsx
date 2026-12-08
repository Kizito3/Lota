"use client";

import { useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

interface Props {
  children: ReactNode;
}

/** Tips its content back in perspective and straightens it as it scrolls up into view. */
const ScrollTilt = ({ children }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.25"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [18, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);

  return (
    <div ref={ref} className="perspective-[1600px]">
      <motion.div style={{ rotateX, scale, transformOrigin: "center top" }}>{children}</motion.div>
    </div>
  );
};

export default ScrollTilt;
