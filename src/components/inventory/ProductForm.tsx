"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CategoryField from "@/components/ui/CategoryField";
import { Textarea } from "@/components/ui/textarea";
import { useCreateCategory, useCreateProduct, useUpdateProduct } from "@/features/products/mutations";
import { productFormSchema, type ProductFormValues } from "@/features/products/schemas";
import ImageUpload from "./ImageUpload";

interface Props {
  business: Pick<Business, "id" | "slug">;
  categories: ProductCategory[];
  /** The product being edited. Leave out to add a new one. */
  product?: ProductDetail;
}

/** A form value that is empty becomes "not given". */
const given = (value: string) => (value.trim() ? value.trim() : undefined);

const ProductForm = ({ business, categories, product }: Props) => {
  const router = useRouter();
  const createProduct = useCreateProduct();
  const createCategory = useCreateCategory();
  const updateProduct = useUpdateProduct();
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [imageChanged, setImageChanged] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: product?.name ?? "",
      categoryId: product?.categoryId ?? "",
      sellingPrice: product ? trimZeros(product.sellingPrice) : "",
      costPrice: product ? trimZeros(product.costPrice) : "",
      openingQuantity: "",
      lowStockThreshold: product ? trimZeros(product.lowStockThreshold) : "",
      unit: product?.unit ?? "pcs",
      sku: product?.sku ?? "",
      barcode: product?.barcode ?? "",
      description: product?.description ?? "",
    },
  });

  const saving = createProduct.isPending || updateProduct.isPending;
  const listHref = `/app/${business.slug}/inventory`;

  const onSubmit = (values: ProductFormValues) => {
    const body: UpdateProductBody = {
      name: values.name,
      sellingPrice: values.sellingPrice,
      costPrice: given(values.costPrice),
      lowStockThreshold: given(values.lowStockThreshold),
      unit: given(values.unit),
      sku: given(values.sku),
      barcode: given(values.barcode),
      description: given(values.description),
      categoryId: given(values.categoryId),
      imageUrl: given(imageUrl),
    };

    if (product) {
      updateProduct.mutate(
        { businessId: business.id, productId: product.id, body },
        {
          onSuccess: () => {
            reset(values);
            setImageChanged(false);
            router.refresh();
          },
        },
      );
    } else {
      createProduct.mutate(
        { businessId: business.id, body: { ...body, openingQuantity: given(values.openingQuantity) } },
        { onSuccess: () => router.push(listHref) },
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6">
      <section className="grid gap-5 rounded-2xl border bg-card p-5 sm:p-7" aria-labelledby="basics-heading">
        <h2 id="basics-heading" className="font-medium">
          Product details
        </h2>
        <ImageUpload
          businessId={business.id}
          value={imageUrl}
          onChange={(url) => {
            setImageUrl(url);
            setImageChanged(true);
          }}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="name" label="Product name" error={errors.name?.message} className="sm:col-span-2">
            <Input id="name" aria-invalid={!!errors.name} aria-describedby="name-message" className="h-11" {...register("name")} />
          </FormField>
          <FormField id="categoryId" label="Category" optional className="sm:col-span-2">
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <CategoryField
                  id="categoryId"
                  categories={categories}
                  value={field.value}
                  onChange={field.onChange}
                  onCreate={(name) => createCategory.mutateAsync({ businessId: business.id, name })}
                  clearable
                />
              )}
            />
          </FormField>
          <FormField id="description" label="Description" optional error={errors.description?.message} className="sm:col-span-2">
            <Textarea id="description" rows={3} aria-invalid={!!errors.description} aria-describedby="description-message" {...register("description")} />
          </FormField>
        </div>
      </section>

      <section className="grid gap-5 rounded-2xl border bg-card p-5 sm:p-7" aria-labelledby="pricing-heading">
        <h2 id="pricing-heading" className="font-medium">
          Price and stock
        </h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="sellingPrice" label="Selling price (₦)" error={errors.sellingPrice?.message}>
            <Input id="sellingPrice" inputMode="decimal" aria-invalid={!!errors.sellingPrice} aria-describedby="sellingPrice-message" className="h-11" {...register("sellingPrice")} />
          </FormField>
          <FormField id="costPrice" label="Cost price (₦)" optional hint="What you pay for it. Used to work out profit." error={errors.costPrice?.message}>
            <Input id="costPrice" inputMode="decimal" aria-invalid={!!errors.costPrice} aria-describedby="costPrice-message" className="h-11" {...register("costPrice")} />
          </FormField>
          {product ? null : (
            <FormField id="openingQuantity" label="Quantity in stock" optional error={errors.openingQuantity?.message}>
              <Input id="openingQuantity" inputMode="decimal" aria-invalid={!!errors.openingQuantity} aria-describedby="openingQuantity-message" className="h-11" {...register("openingQuantity")} />
            </FormField>
          )}
          <FormField id="lowStockThreshold" label="Low-stock level" optional hint="You are warned when stock falls to this number." error={errors.lowStockThreshold?.message}>
            <Input id="lowStockThreshold" inputMode="decimal" aria-invalid={!!errors.lowStockThreshold} aria-describedby="lowStockThreshold-message" className="h-11" {...register("lowStockThreshold")} />
          </FormField>
          <FormField id="unit" label="Unit" hint="How you count it: pcs, kg, litre, carton…" error={errors.unit?.message}>
            <Input id="unit" aria-invalid={!!errors.unit} aria-describedby="unit-message" className="h-11" {...register("unit")} />
          </FormField>
        </div>
      </section>

      <section className="grid gap-5 rounded-2xl border bg-card p-5 sm:p-7" aria-labelledby="codes-heading">
        <h2 id="codes-heading" className="font-medium">
          Codes
        </h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="sku" label="SKU" optional hint="Your own code for the product." error={errors.sku?.message}>
            <Input id="sku" aria-invalid={!!errors.sku} aria-describedby="sku-message" className="h-11" {...register("sku")} />
          </FormField>
          <FormField id="barcode" label="Barcode" optional hint="Scan it, or type the number." error={errors.barcode?.message}>
            <Input id="barcode" inputMode="numeric" aria-invalid={!!errors.barcode} aria-describedby="barcode-message" className="h-11" {...register("barcode")} />
          </FormField>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" className="h-11 rounded-full px-6" disabled={saving || (!!product && !isDirty && !imageChanged)}>
          {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {product ? "Save changes" : "Add product"}
        </Button>
        <Button type="button" variant="ghost" className="h-11 rounded-full px-5" onClick={() => router.push(listHref)}>
          {product ? "Back to inventory" : "Cancel"}
        </Button>
      </div>
    </form>
  );
};

/** "9500.00" shows as "9500", and "2.500" as "2.5", in the form fields. */
function trimZeros(value: string) {
  return value.includes(".") ? value.replace(/\.?0+$/, "") : value;
}

export default ProductForm;
