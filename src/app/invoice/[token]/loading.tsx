import PageSkeleton from "@/components/ui/loading-states/PageSkeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <PageSkeleton />
    </div>
  );
}
