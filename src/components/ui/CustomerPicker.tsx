"use client";

import { useState } from "react";
import { Loader2, UserPlus, X } from "lucide-react";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateCustomer } from "@/features/customers/mutations";
import { formatMoney } from "@/library/money";

interface Props {
  businessId: string;
  currency: string;
  customers: CustomerOption[];
  selected: CustomerOption | null;
  onSelect: (customer: CustomerOption | null) => void;
  onAdded: (customer: CustomerOption) => void;
  /** The customer can be left out (a walk-in sale). Invoices need one. */
  optional?: boolean;
}

const selectClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

/** Who the sale is for. Optional, except for credit. A new customer can be added on the spot. */
const CustomerPicker = ({ businessId, currency, customers, selected, onSelect, onAdded, optional = true }: Props) => {
  const createCustomer = useCreateCustomer();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const add = () => {
    setError("");
    createCustomer.mutate(
      { businessId, body: { name, phone: phone.trim() || undefined } },
      {
        onSuccess: (customer) => {
          onAdded(customer);
          onSelect(customer);
          setName("");
          setPhone("");
          setAdding(false);
        },
        onError: (failure) => setError(failure.errors?.[0]?.message ?? failure.message),
      },
    );
  };

  return (
    <div className="grid gap-3">
      <FormField id="customer-picker" label="Customer" optional={optional}>
        <div className="flex gap-2">
          <select
            id="customer-picker"
            value={selected?.id ?? ""}
            className={selectClass}
            onChange={(event) => onSelect(customers.find((customer) => customer.id === event.target.value) ?? null)}
          >
            <option value="">{optional ? "Walk-in customer" : "Choose a customer"}</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
                {customer.phone ? ` · ${customer.phone}` : ""}
              </option>
            ))}
          </select>
          <Button type="button" variant="outline" className="h-11" aria-expanded={adding} onClick={() => setAdding((open) => !open)}>
            {adding ? <X aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
            <span className="sr-only">{adding ? "Cancel new customer" : "Add a new customer"}</span>
          </Button>
        </div>
      </FormField>
      {selected && Number(selected.outstandingBalance) > 0 ? (
        <p className="text-sm text-muted-foreground">
          {selected.name} already owes {formatMoney(selected.outstandingBalance, currency)}.
        </p>
      ) : null}

      {adding ? (
        <div className="grid gap-3 rounded-xl border bg-secondary/40 p-3">
          <Input aria-label="Customer name" placeholder="Customer name" value={name} className="h-11 bg-background" onChange={(event) => setName(event.target.value)} />
          <Input
            aria-label="Customer phone number"
            placeholder="Phone number (optional)"
            inputMode="tel"
            value={phone}
            className="h-11 bg-background"
            onChange={(event) => setPhone(event.target.value)}
          />
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button type="button" className="h-11" disabled={createCustomer.isPending || !name.trim()} onClick={add}>
            {createCustomer.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            Add customer
          </Button>
        </div>
      ) : null}
    </div>
  );
};

export default CustomerPicker;
