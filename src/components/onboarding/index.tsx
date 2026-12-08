"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCompleteOnboarding, useCreateBusiness } from "@/features/businesses/mutations";
import { useCreateProduct } from "@/features/products/mutations";
import type { BusinessContactValues, BusinessDetailsValues } from "@/features/businesses/schemas";
import type { FirstProductValues } from "@/features/products/schemas";
import ContactStep from "./ContactStep";
import DetailsStep from "./DetailsStep";
import ProductStep from "./ProductStep";

interface PendingBusiness {
  id: string;
  slug: string;
  name: string;
}

interface Props {
  firstName: string;
  pendingBusiness: PendingBusiness | null;
}

const STEPS = [
  {
    title: "Tell us about your business",
    description: "Two quick questions so we can set things up the right way.",
  },
  {
    title: "Where can customers reach you?",
    description: "These details appear on your receipts and invoices. You can change them later.",
  },
  {
    title: "Add your first product",
    description: "Start with something you sell every day. You can add the rest from your dashboard.",
  },
];

const optional = (value: string) => (value.trim() ? value.trim() : undefined);

const Onboarding = ({ firstName, pendingBusiness }: Props) => {
  const router = useRouter();
  const [step, setStep] = useState(pendingBusiness ? 2 : 0);
  const [details, setDetails] = useState<BusinessDetailsValues | null>(null);
  const [business, setBusiness] = useState<PendingBusiness | null>(pendingBusiness);

  const createBusiness = useCreateBusiness();
  const createProduct = useCreateProduct();
  const completeOnboarding = useCompleteOnboarding();

  const current = STEPS[step] ?? STEPS[0]!;

  const handleDetails = (values: BusinessDetailsValues) => {
    setDetails(values);
    setStep(1);
  };

  const handleContact = (values: BusinessContactValues) => {
    if (!details) {
      setStep(0);
      return;
    }
    createBusiness.mutate(
      {
        name: details.name,
        category: details.category,
        phone: values.phone,
        address: values.address,
        city: optional(values.city),
        state: optional(values.state),
        currency: values.currency,
      },
      {
        onSuccess: (created) => {
          setBusiness({ id: created.id, slug: created.slug, name: created.name });
          setStep(2);
        },
      },
    );
  };

  const finish = (target: PendingBusiness) => {
    completeOnboarding.mutate(target.id, {
      onSuccess: () => {
        router.replace(`/app/${target.slug}/dashboard`);
        router.refresh();
      },
    });
  };

  const handleProduct = (values: FirstProductValues) => {
    if (!business) return;
    createProduct.mutate(
      {
        businessId: business.id,
        body: {
          name: values.name,
          sellingPrice: values.sellingPrice,
          costPrice: optional(values.costPrice),
          openingQuantity: optional(values.openingQuantity),
          lowStockThreshold: optional(values.lowStockThreshold),
        },
      },
      { onSuccess: () => finish(business) },
    );
  };

  const busy = createProduct.isPending || completeOnboarding.isPending || completeOnboarding.isSuccess;

  return (
    <div className="grid gap-8">
      <div className="grid gap-3">
        <p className="text-sm font-medium text-primary">
          Step {step + 1} of {STEPS.length}
        </p>
        <div
          className="flex gap-1.5"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={step + 1}
        >
          {STEPS.map((item, index) => (
            <span
              key={item.title}
              className={`h-1 flex-1 rounded-full ${index <= step ? "bg-primary" : "bg-border"}`}
            />
          ))}
        </div>
        <h1 className="mt-2 font-display text-4xl leading-tight tracking-tight sm:text-5xl">
          {step === 0 ? `Welcome, ${firstName}. ` : null}
          {current.title}
        </h1>
        <p className="text-muted-foreground">
          {step === 2 && business ? `${business.name} is ready. ` : null}
          {current.description}
        </p>
      </div>

      <div className="rounded-2xl border bg-card p-5 shadow-xs sm:p-7">
        {step === 0 ? <DetailsStep defaultValues={details} onNext={handleDetails} /> : null}
        {step === 1 ? (
          <ContactStep
            submitting={createBusiness.isPending}
            onBack={() => setStep(0)}
            onSubmit={handleContact}
          />
        ) : null}
        {step === 2 && business ? (
          <ProductStep busy={busy} onSubmit={handleProduct} onSkip={() => finish(business)} />
        ) : null}
      </div>
    </div>
  );
};

export default Onboarding;
