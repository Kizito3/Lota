import Link from "next/link";
import { cn } from "@/library/utils";

interface Props {
  href?: string;
  className?: string;
}

const Logo = ({ href = "/", className }: Props) => {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-md font-medium tracking-tight focus-visible:outline-2",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-7 place-items-center rounded-lg bg-primary font-display text-lg leading-none text-primary-foreground"
      >
        N
      </span>
      <span className="text-[1.05rem]">NaijaBiz</span>
    </Link>
  );
};

export default Logo;
