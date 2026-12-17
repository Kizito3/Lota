"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useArchiveProduct } from "@/features/products/mutations";

interface Props {
  businessId: string;
  businessSlug: string;
  productId: string;
  name: string;
}

/** Removes a product from the catalogue, after one more tap to confirm. */
const ArchiveProductButton = ({ businessId, businessSlug, productId, name }: Props) => {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const archive = useArchiveProduct();

  if (!confirming) {
    return (
      <Button type="button" variant="outline" className="h-11 rounded-full px-5 text-destructive" onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden="true" />
        Remove product
      </Button>
    );
  }

  return (
    <div className="grid gap-3 rounded-2xl border border-destructive/40 p-4" role="group" aria-label={`Confirm removing ${name}`}>
      <p className="text-sm">
        Remove <span className="font-medium">{name}</span> from your inventory? Past sales and stock history are kept.
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="destructive"
          disabled={archive.isPending}
          onClick={() =>
            archive.mutate(
              { businessId, productId },
              { onSuccess: () => router.push(`/app/${businessSlug}/inventory`) },
            )
          }
        >
          {archive.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Yes, remove it
        </Button>
        <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>
          Keep it
        </Button>
      </div>
    </div>
  );
};

export default ArchiveProductButton;
