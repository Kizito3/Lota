import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

interface Props {
  page: number;
  pageCount: number;
  /** Path of the list, without a query string. */
  basePath: string;
  /** Other query parameters to keep on every link, e.g. a search ("q=rice"). */
  query?: string;
  /** Link text for the previous and next pages. */
  previousLabel?: string;
  nextLabel?: string;
}

const linkClass =
  "inline-flex h-11 items-center gap-2 rounded-full border bg-card px-5 text-sm font-medium transition-colors hover:bg-secondary";

const hrefFor = (basePath: string, page: number, query?: string) => {
  const params = new URLSearchParams(query);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `${basePath}?${search}` : basePath;
};

const Pagination = ({ page, pageCount, basePath, query, previousLabel = "Newer", nextLabel = "Older" }: Props) => {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label="Pages" className="mt-14 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={hrefFor(basePath, page - 1, query)} rel="prev" className={linkClass}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          {previousLabel}
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted-foreground">
        Page {page} of {pageCount}
      </p>
      {page < pageCount ? (
        <Link href={hrefFor(basePath, page + 1, query)} rel="next" className={linkClass}>
          {nextLabel}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
};

export default Pagination;
