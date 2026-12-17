"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { usePurchaseFormData } from "@/features/purchases/queries";
import PurchaseForm from "./PurchaseForm";

interface Props {
  business: Pick<Business, "id" | "slug" | "currency">;
  /** Open as soon as the page loads. */
  initialOpen?: boolean;
}

/** "New purchase" button that opens the order form over the current page. */
const NewPurchaseDialog = ({ business, initialOpen = false }: Props) => {
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen);
  const data = usePurchaseFormData(business.id, open);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next && initialOpen) router.replace(`/app/${business.slug}/purchases`);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button className="h-11 rounded-full px-5">
          <Plus aria-hidden="true" />
          New purchase
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto p-4 sm:max-w-2xl sm:p-6"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <SheetTitle className="font-display text-3xl font-normal tracking-tight">New purchase</SheetTitle>
        <SheetDescription>Choose a supplier and the products you are buying from them.</SheetDescription>

        <div className="mt-6">
          {data.isPending ? (
            <p className="flex items-center justify-center gap-2 py-24 text-muted-foreground" role="status">
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              Loading your products…
            </p>
          ) : data.isError ? (
            <div role="alert" className="grid justify-items-center gap-3 py-24 text-center">
              <p className="text-muted-foreground">This could not load. Check your connection and try again.</p>
              <Button type="button" variant="outline" onClick={() => data.refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            <PurchaseForm business={business} products={data.data.products} suppliers={data.data.suppliers} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default NewPurchaseDialog;
