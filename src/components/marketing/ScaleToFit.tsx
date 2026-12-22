"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Sizes the box before the script runs, so the page does not jump. */
  className?: string;
  /** Gives the content the fixed width it is laid out at. */
  contentClassName: string;
}

/** Lays content out at a fixed width, then scales it to fit the space available. */
const ScaleToFit = ({ children, className = "", contentClassName }: Props) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const content = contentRef.current;
    if (!box || !content) return;

    // offsetWidth and offsetHeight ignore transforms, so these stay the unscaled sizes.
    const fit = () => {
      const scale = box.clientWidth / content.offsetWidth;
      content.style.transform = `scale(${scale})`;
      content.style.visibility = "visible";
      box.style.height = `${content.offsetHeight * scale}px`;
    };

    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={boxRef} aria-hidden="true" className={`relative w-full ${className}`}>
      <div ref={contentRef} className={`invisible absolute top-0 left-0 origin-top-left ${contentClassName}`}>
        {children}
      </div>
    </div>
  );
};

export default ScaleToFit;
