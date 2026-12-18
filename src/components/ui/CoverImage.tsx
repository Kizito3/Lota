import Image from "next/image";
import { cn } from "@/library/utils";

interface Props {
  src: string;
  /** Use "" when the picture is only decoration. */
  alt: string;
  /** Fill the parent, which must be positioned. Otherwise a wide 16:9 picture. */
  fill?: boolean;
  className?: string;
}

/**
 * A blog cover from any https address. Not resized by Next: allowing every host there would let
 * anyone use this site to fetch and resize arbitrary files.
 */
const CoverImage = ({ src, alt, fill, className }: Props) => (
  <Image
    src={src}
    alt={alt}
    unoptimized
    {...(fill ? { fill: true } : { width: 1200, height: 675 })}
    className={cn("object-cover", !fill && "aspect-video h-auto w-full", className)}
  />
);

export default CoverImage;
