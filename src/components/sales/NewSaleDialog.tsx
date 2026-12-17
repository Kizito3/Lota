"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { usePosData } from "@/features/sales/queries";
import Pos from "./Pos";

interface Props {
  business: Pick<Business, "id" | "slug" | "currency" | "allowNegativeStock">;
  /** Open as soon as the page loads, e.g. from "New sale" on a receipt. */
  initialOpen?: boolean;
}

/** "New sale" button that opens the sale screen over the current page. */
const NewSaleDialog = ({ business, initialOpen = false }: Props) => {
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen);
  const data = usePosData(business.id, open);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    // Drop "?new=1" so a refresh does not reopen it.
    if (!next && initialOpen) router.replace(`/app/${business.slug}/sales`);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button className="h-11 rounded-full px-5">
          <Plus aria-hidden="true" />
          New sale
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto p-4 sm:max-w-none sm:p-6 lg:px-10"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <SheetTitle className="font-display text-3xl font-normal tracking-tight">New sale</SheetTitle>
        <SheetDescription className="sr-only">Choose products, take payment and record the sale.</SheetDescription>

        <div className="mt-6">
          {data.isPending ? (
            <p className="flex items-center justify-center gap-2 py-24 text-muted-foreground" role="status">
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              Loading your products…
            </p>
          ) : data.isError ? (
            <div role="alert" className="grid justify-items-center gap-3 py-24 text-center">
              <p className="text-muted-foreground">The sale screen could not load. Check your connection and try again.</p>
              <Button type="button" variant="outline" onClick={() => data.refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            <Pos business={business} products={data.data.products} customers={data.data.customers} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default NewSaleDialog;
