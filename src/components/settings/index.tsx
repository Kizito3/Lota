"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import FormField from "@/components/ui/FormField";
import OptionSelect from "@/components/ui/OptionSelect";
import { BUSINESS_CATEGORIES, NIGERIAN_STATES } from "@/constants";
import { useUpdateBusiness } from "@/features/businesses/mutations";
import { businessSettingsSchema, type BusinessSettingsValues } from "@/features/businesses/schemas";

const STATE_OPTIONS = NIGERIAN_STATES.map((state) => ({ value: state, label: state }));

interface Props {
  business: Business;
}

const Settings = ({ business }: Props) => {
  const router = useRouter();
  const updateBusiness = useUpdateBusiness();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<BusinessSettingsValues>({
    resolver: zodResolver(businessSettingsSchema),
    defaultValues: {
      name: business.name,
      category: business.category,
      phone: business.phone,
      address: business.address,
      city: business.city ?? "",
      state: business.state ?? "",
      email: business.email ?? "",
      allowNegativeStock: business.allowNegativeStock,
    },
  });

  const onSubmit = (values: BusinessSettingsValues) => {
    updateBusiness.mutate(
      { businessId: business.id, body: values },
      {
        onSuccess: (updated) => {
          reset({
            name: updated.name,
            category: updated.category,
            phone: updated.phone,
            address: updated.address,
            city: updated.city ?? "",
            state: updated.state ?? "",
            email: updated.email ?? "",
            allowNegativeStock: updated.allowNegativeStock,
          });
          router.refresh();
        },
      },
    );
  };

  return (
    <div className="grid max-w-3xl gap-8">
      <div className="grid gap-1">
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Business settings</h1>
        <p className="text-muted-foreground">
          These details appear on your receipts and invoices.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6">
        <section className="grid gap-5 rounded-2xl border bg-card p-5 sm:p-7" aria-labelledby="profile-heading">
          <h2 id="profile-heading" className="font-medium">
            Business profile
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="name" label="Business name" error={errors.name?.message} className="sm:col-span-2">
              <Input id="name" aria-invalid={!!errors.name} aria-describedby="name-message" className="h-11" {...register("name")} />
            </FormField>
            <FormField id="category" label="Business type" error={errors.category?.message}>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <OptionSelect
                    id="category"
                    value={field.value}
                    onChange={field.onChange}
                    options={BUSINESS_CATEGORIES}
                    placeholder="Choose a business type"
                    invalid={!!errors.category}
                  />
                )}
              />
            </FormField>
            <FormField id="phone" label="Phone number" error={errors.phone?.message}>
              <Input id="phone" type="tel" inputMode="tel" aria-invalid={!!errors.phone} aria-describedby="phone-message" className="h-11" {...register("phone")} />
            </FormField>
            <FormField id="email" label="Email address" optional error={errors.email?.message} className="sm:col-span-2">
              <Input id="email" type="email" inputMode="email" aria-invalid={!!errors.email} aria-describedby="email-message" className="h-11" {...register("email")} />
            </FormField>
            <FormField id="address" label="Address" error={errors.address?.message} className="sm:col-span-2">
              <Input id="address" aria-invalid={!!errors.address} aria-describedby="address-message" className="h-11" {...register("address")} />
            </FormField>
            <FormField id="city" label="City or town" optional error={errors.city?.message}>
              <Input id="city" aria-invalid={!!errors.city} aria-describedby="city-message" className="h-11" {...register("city")} />
            </FormField>
            <FormField id="state" label="State" optional error={errors.state?.message}>
              <Controller
                control={control}
                name="state"
                render={({ field }) => (
                  <OptionSelect
                    id="state"
                    value={field.value}
                    onChange={field.onChange}
                    options={STATE_OPTIONS}
                    placeholder="Choose a state"
                  />
                )}
              />
            </FormField>
          </div>
        </section>

        <section className="grid gap-4 rounded-2xl border bg-card p-5 sm:p-7" aria-labelledby="stock-heading">
          <h2 id="stock-heading" className="font-medium">
            Stock
          </h2>
          <div className="flex items-start justify-between gap-6">
            <div className="grid gap-1">
              <label htmlFor="allow-negative-stock" className="text-sm font-medium">
                Allow selling more than you have in stock
              </label>
              <p id="allow-negative-stock-hint" className="text-sm text-muted-foreground">
                Leave this off to stop a sale when the count says an item is out of stock. Turn it on
                only if your stock counts are often behind.
              </p>
            </div>
            <Controller
              control={control}
              name="allowNegativeStock"
              render={({ field }) => (
                <Switch
                  id="allow-negative-stock"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  aria-describedby="allow-negative-stock-hint"
                />
              )}
            />
          </div>
        </section>

        <div className="flex justify-end">
          <Button type="submit" disabled={!isDirty || updateBusiness.isPending} className="h-11 rounded-full px-8">
            {updateBusiness.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
