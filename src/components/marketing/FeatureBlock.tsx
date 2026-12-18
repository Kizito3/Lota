import type { ReactNode } from "react";
import { Check } from "lucide-react";
import Reveal from "@/components/ui/Reveal";

const TONES = {
  emerald: "bg-grain-emerald",
  mint: "bg-grain-mint",
  gold: "bg-grain-gold",
};

interface Props {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  visual: ReactNode;
  tone: keyof typeof TONES;
  reverse?: boolean;
}

/** One feature: copy and a checklist beside an illustration on a grainy gradient panel. */
const FeatureBlock = ({ id, eyebrow, title, body, points, visual, tone, reverse = false }: Props) => {
  return (
    <article
      aria-labelledby={id}
      className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-2 lg:gap-16"
    >
      <Reveal className={reverse ? "lg:order-2" : undefined}>
        <p className="text-sm font-medium text-primary">{eyebrow}</p>
        <h3 id={id} className="mt-3 font-display text-3xl leading-tight sm:text-4xl">
          {title}
        </h3>
        <p className="mt-4 text-muted-foreground">{body}</p>
        <ul className="mt-6 grid gap-3">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-3 text-sm">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Check className="size-3" aria-hidden="true" />
              </span>
              {point}
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal delay={0.15} y={40}>
        <div
          aria-hidden="true"
          className={`grain relative flex min-h-80 items-center justify-center rounded-[2rem] p-6 sm:min-h-[26rem] sm:p-10 ${TONES[tone]}`}
        >
          <Reveal delay={0.35} y={28} className="flex w-full justify-center">
            {visual}
          </Reveal>
        </div>
      </Reveal>
    </article>
  );
};

export default FeatureBlock;
