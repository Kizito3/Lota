"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/ui/FormField";
import { firstProductSchema, type FirstProductValues } from "@/features/products/schemas";

interface Props {
  busy: boolean;
  onSubmit: (values: FirstProductValues) => void;
  onSkip: () => void;
}

const ProductStep = ({ busy, onSubmit, onSkip }: Props) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FirstProductValues>({
    resolver: zodResolver(firstProductSchema),
    defaultValues: {
      name: "",
      sellingPrice: "",
      costPrice: "",
      openingQuantity: "",
      lowStockThreshold: "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
      <FormField
        id="product-name"
        label="Product name"
        hint="For example: Peak Milk 400g tin, or Ankara fabric (per yard)."
        error={errors.name?.message}
      >
        <Input
          id="product-name"
          aria-invalid={!!errors.name}
          aria-describedby="product-name-message"
          className="h-11"
          {...register("name")}
        />
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="selling-price" label="Selling price" error={errors.sellingPrice?.message}>
          <Input
            id="selling-price"
            inputMode="decimal"
            aria-invalid={!!errors.sellingPrice}
            aria-describedby="selling-price-message"
            className="h-11"
            {...register("sellingPrice")}
          />
        </FormField>
        <FormField
          id="cost-price"
          label="Cost price"
          optional
          hint="What you paid. Used to work out profit."
          error={errors.costPrice?.message}
        >
          <Input
            id="cost-price"
            inputMode="decimal"
            aria-invalid={!!errors.costPrice}
            aria-describedby="cost-price-message"
            className="h-11"
            {...register("costPrice")}
          />
        </FormField>
        <FormField
          id="opening-quantity"
          label="Quantity in stock"
          optional
          error={errors.openingQuantity?.message}
        >
          <Input
            id="opening-quantity"
            inputMode="decimal"
            aria-invalid={!!errors.openingQuantity}
            aria-describedby="opening-quantity-message"
            className="h-11"
            {...register("openingQuantity")}
          />
        </FormField>
        <FormField
          id="low-stock"
          label="Warn me when stock falls to"
          optional
          error={errors.lowStockThreshold?.message}
        >
          <Input
            id="low-stock"
            inputMode="decimal"
            aria-invalid={!!errors.lowStockThreshold}
            aria-describedby="low-stock-message"
            className="h-11"
            {...register("lowStockThreshold")}
          />
        </FormField>
      </div>

      <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row">
        <Button type="button" variant="ghost" onClick={onSkip} disabled={busy} className="h-11 rounded-full">
          Skip for now
        </Button>
        <Button type="submit" disabled={busy} className="h-11 rounded-full sm:px-8">
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Add product and finish
        </Button>
      </div>
    </form>
  );
};

export default ProductStep;
