import Image from "next/image";
import { Package } from "lucide-react";
import { cn } from "@/library/utils";

interface Props {
  src: string | null;
  name: string;
  className?: string;
}

/** A product photo, or a neutral box with an icon when it has none. */
const ProductThumb = ({ src, name, className }: Props) => {
  return (
    <span
      className={cn("relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary text-muted-foreground", className)}
    >
      {src ? (
        <Image src={src} alt={name} fill sizes="96px" className="object-cover" />
      ) : (
        <Package className="size-6" aria-hidden="true" />
      )}
    </span>
  );
};

export default ProductThumb;
