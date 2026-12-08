"use client";

import { useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

interface Props {
  items: FaqItem[];
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Questions that open one at a time: opening one closes the other, and answers slide open and shut.
 * Closed answers stay in the HTML (made inert) so search engines still read them.
 */
const FaqAccordion = ({ items }: Props) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const baseId = useId();
  const duration = reduceMotion ? 0 : 0.45;

  return (
    <div className="divide-y border-y">
      {items.map((item, index) => {
        const open = openIndex === index;
        const buttonId = `${baseId}-question-${index}`;
        const panelId = `${baseId}-answer-${index}`;

        return (
          <div key={item.question}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenIndex(open ? null : index)}
                className="flex w-full cursor-pointer items-start justify-between gap-6 rounded-md py-5 text-left text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                {item.question}
                <Plus
                  aria-hidden="true"
                  className={`mt-0.5 size-5 shrink-0 transition-transform duration-300 ${
                    open ? "rotate-45 text-primary" : "text-muted-foreground"
                  }`}
                />
              </button>
            </h3>
            <motion.div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              inert={!open}
              initial={false}
              animate={open ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
              transition={{
                height: { duration, ease: EASE },
                opacity: { duration: duration * 0.6, ease: "easeOut", delay: open ? duration * 0.2 : 0 },
              }}
              className="overflow-hidden"
            >
              <p className="pb-5 pr-10 text-sm text-muted-foreground">{item.answer}</p>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
};

export default FaqAccordion;
