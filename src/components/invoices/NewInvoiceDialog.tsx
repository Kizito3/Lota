"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useInvoiceFormData } from "@/features/invoices/queries";
import InvoiceForm from "./InvoiceForm";

interface Props {
  business: Pick<Business, "id" | "slug" | "currency">;
  today: string;
  /** Open as soon as the page loads. */
  initialOpen?: boolean;
}

/** "New invoice" button that opens the invoice form over the current page. */
const NewInvoiceDialog = ({ business, today, initialOpen = false }: Props) => {
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen);
  const data = useInvoiceFormData(business.id, open);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next && initialOpen) router.replace(`/app/${business.slug}/invoices`);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button className="h-11 rounded-full px-5">
          <Plus aria-hidden="true" />
          New invoice
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto p-4 sm:max-w-2xl sm:p-6"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <SheetTitle className="font-display text-3xl font-normal tracking-tight">New invoice</SheetTitle>
        <SheetDescription>Bill a customer for goods or services. It is numbered as soon as you create it.</SheetDescription>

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
            <InvoiceForm business={business} products={data.data.products} customers={data.data.customers} today={today} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default NewInvoiceDialog;
