import type { ReactNode } from "react";
import Reveal from "@/components/ui/Reveal";

interface Props {
  id: string;
  eyebrow: string;
  title: ReactNode;
  description?: string;
  align?: "center" | "left";
}

/** Eyebrow, serif heading and lead paragraph used at the top of each home page section. */
const SectionHeading = ({ id, eyebrow, title, description, align = "center" }: Props) => {
  const centered = align === "center";

  return (
    <Reveal className={centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-sm font-medium text-primary">{eyebrow}</p>
      <h2 id={id} className="mt-3 font-display text-4xl leading-[1.05] sm:text-5xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-5 text-base text-muted-foreground sm:text-lg">{description}</p>
      ) : null}
    </Reveal>
  );
};

export default SectionHeading;
