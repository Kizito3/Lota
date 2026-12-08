import PageSkeleton from "@/components/ui/loading-states/PageSkeleton";

export default function Loading() {
  return (
    <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <PageSkeleton />
    </div>
  );
}
