"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/ui/FormField";
import OptionSelect from "@/components/ui/OptionSelect";
import { BUSINESS_CATEGORIES } from "@/constants";
import { businessDetailsSchema, type BusinessDetailsValues } from "@/features/businesses/schemas";

interface Props {
  defaultValues: BusinessDetailsValues | null;
  onNext: (values: BusinessDetailsValues) => void;
}

const DetailsStep = ({ defaultValues, onNext }: Props) => {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<BusinessDetailsValues>({
    resolver: zodResolver(businessDetailsSchema),
    defaultValues: defaultValues ?? { name: "", category: undefined },
  });

  return (
    <form onSubmit={handleSubmit(onNext)} noValidate className="grid gap-5">
      <FormField
        id="name"
        label="Business name"
        hint="As your customers know it. It appears on receipts and invoices."
        error={errors.name?.message}
      >
        <Input
          id="name"
          autoComplete="organization"
          aria-invalid={!!errors.name}
          aria-describedby="name-message"
          className="h-11"
          {...register("name")}
        />
      </FormField>

      <FormField id="category" label="What do you sell?" error={errors.category?.message}>
        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <OptionSelect
              id="category"
              value={field.value ?? ""}
              onChange={field.onChange}
              options={BUSINESS_CATEGORIES}
              placeholder="Choose a business type"
              invalid={!!errors.category}
            />
          )}
        />
      </FormField>

      <Button type="submit" className="mt-2 h-11 w-full rounded-full sm:w-auto sm:justify-self-start sm:px-8">
        Continue
      </Button>
    </form>
  );
};

export default DetailsStep;
