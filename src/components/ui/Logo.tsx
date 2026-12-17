import Link from "next/link";
import { cn } from "@/library/utils";

interface Props {
  href?: string;
  className?: string;
  /** "onDark" is for the dark green sidebar. */
  tone?: "default" | "onDark";
}

const Logo = ({ href = "/", className, tone = "default" }: Props) => {
  const onDark = tone === "onDark";

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-md font-medium tracking-tight focus-visible:outline-2",
        onDark && "gap-2.5 text-white",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-7 place-items-center rounded-lg bg-primary font-display text-lg leading-none text-primary-foreground",
          onDark && "size-8 rounded-lg bg-sidebar-brand text-xl text-sidebar",
        )}
      >
        N
      </span>
      <span className={cn("text-[1.05rem]", onDark && "text-xl font-bold")}>NaijaBiz</span>
    </Link>
  );
};

export default Logo;
