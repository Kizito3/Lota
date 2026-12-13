import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

interface Props {
  page: number;
  pageCount: number;
  /** Path of the list, without a query string. */
  basePath: string;
}

const linkClass =
  "inline-flex h-11 items-center gap-2 rounded-full border bg-card px-5 text-sm font-medium transition-colors hover:bg-secondary";

const hrefFor = (basePath: string, page: number) => (page <= 1 ? basePath : `${basePath}?page=${page}`);

const Pagination = ({ page, pageCount, basePath }: Props) => {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pages" className="mt-14 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={hrefFor(basePath, page - 1)} rel="prev" className={linkClass}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Newer
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted-foreground">
        Page {page} of {pageCount}
      </p>
      {page < pageCount ? (
        <Link href={hrefFor(basePath, page + 1)} rel="next" className={linkClass}>
          Older
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
};

export default Pagination;
