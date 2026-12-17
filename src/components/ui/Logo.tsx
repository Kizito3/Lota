import Link from "next/link";
import { LOGO_MARK, LOGO_VIEW_BOX, LOGO_WORDMARK } from "@/components/ui/logo-art";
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
    <Link href={href} aria-label="LOTA home" className={cn("inline-flex items-center rounded-md focus-visible:outline-2", className)}>
      <svg viewBox={LOGO_VIEW_BOX} role="img" aria-hidden="true" className={cn("w-auto", onDark ? "h-9" : "h-8")} fill="none">
        <path d={LOGO_MARK.stem} fill={onDark ? "#e2eecf" : "#114637"} />
        <path d={LOGO_MARK.square} fill="#abcc67" />
        <path d={LOGO_MARK.dot} fill={onDark ? "#e2eecf" : "#114637"} />
        <g transform="translate(0 13)">
          <path d={LOGO_WORDMARK} fill={onDark ? "#ffffff" : "#15392f"} />
        </g>
      </svg>
    </Link>
  );
};

export default Logo;
