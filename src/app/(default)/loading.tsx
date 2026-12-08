import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="mx-auto grid max-w-6xl justify-items-center gap-5 px-5 py-24 sm:px-8">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-14 w-full max-w-2xl" />
      <Skeleton className="h-14 w-3/4 max-w-xl" />
      <Skeleton className="h-5 w-full max-w-md" />
      <div className="flex gap-3">
        <Skeleton className="h-11 w-36 rounded-full" />
        <Skeleton className="h-11 w-32 rounded-full" />
      </div>
      <Skeleton className="mt-10 h-[420px] w-full rounded-[2rem]" />
    </div>
  );
}
