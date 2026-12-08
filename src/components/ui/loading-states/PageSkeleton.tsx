import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  cards?: number;
}

/** Heading plus a grid of cards: the shape of the dashboard and settings pages. */
const PageSkeleton = ({ cards = 6 }: Props) => {
  return (
    <div aria-busy="true" aria-live="polite" className="grid gap-6">
      <span className="sr-only">Loading</span>
      <div className="grid gap-2">
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: cards }, (_, index) => (
          <Skeleton key={index} className="h-32 rounded-2xl" />
        ))}
      </div>
    </div>
  );
};

export default PageSkeleton;
