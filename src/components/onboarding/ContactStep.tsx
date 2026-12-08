"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/ui/FormField";
import OptionSelect from "@/components/ui/OptionSelect";
import { CURRENCIES, NIGERIAN_STATES } from "@/constants";
import { businessContactSchema, type BusinessContactValues } from "@/features/businesses/schemas";

const STATE_OPTIONS = NIGERIAN_STATES.map((state) => ({ value: state, label: state }));

interface Props {
  submitting: boolean;
  onBack: () => void;
  onSubmit: (values: BusinessContactValues) => void;
}

const ContactStep = ({ submitting, onBack, onSubmit }: Props) => {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<BusinessContactValues>({
    resolver: zodResolver(businessContactSchema),
    defaultValues: { phone: "", address: "", city: "", state: "", currency: "NGN" },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
      <FormField
        id="phone"
        label="Business phone number"
        hint="Customers will see this on receipts."
        error={errors.phone?.message}
      >
        <Input
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0803 123 4567"
          aria-invalid={!!errors.phone}
          aria-describedby="phone-message"
          className="h-11"
          {...register("phone")}
        />
      </FormField>

      <FormField id="address" label="Shop or office address" error={errors.address?.message}>
        <Input
          id="address"
          autoComplete="street-address"
          aria-invalid={!!errors.address}
          aria-describedby="address-message"
          className="h-11"
          {...register("address")}
        />
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="city" label="City or town" optional error={errors.city?.message}>
          <Input
            id="city"
            autoComplete="address-level2"
            aria-invalid={!!errors.city}
            aria-describedby="city-message"
            className="h-11"
            {...register("city")}
          />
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

      <FormField
        id="currency"
        label="Currency"
        hint="Prices, receipts and reports will use this currency."
        error={errors.currency?.message}
      >
        <Controller
          control={control}
          name="currency"
          render={({ field }) => (
            <OptionSelect
              id="currency"
              value={field.value}
              onChange={field.onChange}
              options={CURRENCIES}
              placeholder="Choose a currency"
              invalid={!!errors.currency}
            />
          )}
        />
      </FormField>

      <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row">
        <Button type="button" variant="ghost" onClick={onBack} disabled={submitting} className="h-11 rounded-full">
          Back
        </Button>
        <Button type="submit" disabled={submitting} className="h-11 rounded-full sm:px-8">
          {submitting ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          Create my business
        </Button>
      </div>
    </form>
  );
};

export default ContactStep;
