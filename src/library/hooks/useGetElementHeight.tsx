"use client";

import { useEffect, useRef, useState } from "react";

type UseElementHeightReturn<T extends HTMLElement> = {
  ref: React.RefObject<T | null>;
  height: number;
};

export const useElementHeight = <
  T extends HTMLElement = HTMLDivElement,
>(): UseElementHeightReturn<T> => {
  const ref = useRef<T>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!ref.current) return;

    const element = ref.current;

    const updateHeight = () => {
      setHeight(element.offsetHeight);
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(() => {
      updateHeight();
    });

    resizeObserver.observe(element);

    window.addEventListener("resize", updateHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

  return { ref, height };
};
