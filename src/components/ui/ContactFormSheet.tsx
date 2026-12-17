"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Pencil, Plus } from "lucide-react";
import FormField from "@/components/ui/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { contactFormSchema, type ContactFormValues } from "@/library/forms";

interface Props {
  /** "customer", "supplier": used in the headings and button labels. */
  noun: string;
  description: string;
  /** Ask for a contact person as well, e.g. for suppliers. */
  withContactName?: boolean;
  /** Present when editing. */
  initial?: Partial<Record<keyof ContactFormValues, string | null>>;
  pending: boolean;
  /** Saves the form. Call `done` when it worked so the panel closes. */
  onSave: (values: ContactFormValues, done: () => void) => void;
}

/** Add or edit someone you deal with (a customer or supplier), in a panel over the page. */
const ContactFormSheet = ({ noun, description, withContactName = false, initial, pending, onSave }: Props) => {
  const [open, setOpen] = useState(false);
  const editing = !!initial;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: initial?.name ?? "",
      contactName: initial?.contactName ?? "",
      phone: initial?.phone ?? "",
      email: initial?.email ?? "",
      address: initial?.address ?? "",
      notes: initial?.notes ?? "",
    },
  });

  const onSubmit = (values: ContactFormValues) =>
    onSave(values, () => {
      setOpen(false);
      if (!editing) reset();
    });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {editing ? (
          <Button variant="outline" className="h-11 rounded-full px-5">
            <Pencil aria-hidden="true" />
            Edit
          </Button>
        ) : (
          <Button className="h-11 rounded-full px-5">
            <Plus aria-hidden="true" />
            Add {noun}
          </Button>
        )}
      </SheetTrigger>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl font-normal">{editing ? `Edit ${noun}` : `New ${noun}`}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 px-4 pb-6">
          <FormField id="contact-name" label="Name" error={errors.name?.message}>
            <Input id="contact-name" autoComplete="off" className="h-11" aria-invalid={!!errors.name} aria-describedby="contact-name-message" {...register("name")} />
          </FormField>
          {withContactName ? (
            <FormField id="contact-person" label="Contact person" optional error={errors.contactName?.message}>
              <Input id="contact-person" autoComplete="off" className="h-11" aria-invalid={!!errors.contactName} aria-describedby="contact-person-message" {...register("contactName")} />
            </FormField>
          ) : null}
          <FormField id="contact-phone" label="Phone number" optional error={errors.phone?.message}>
            <Input id="contact-phone" type="tel" inputMode="tel" autoComplete="off" className="h-11" aria-invalid={!!errors.phone} aria-describedby="contact-phone-message" {...register("phone")} />
          </FormField>
          <FormField id="contact-email" label="Email" optional error={errors.email?.message}>
            <Input id="contact-email" type="email" autoComplete="off" className="h-11" aria-invalid={!!errors.email} aria-describedby="contact-email-message" {...register("email")} />
          </FormField>
          <FormField id="contact-address" label="Address" optional error={errors.address?.message}>
            <Input id="contact-address" autoComplete="off" className="h-11" aria-invalid={!!errors.address} aria-describedby="contact-address-message" {...register("address")} />
          </FormField>
          <FormField id="contact-notes" label="Notes" optional error={errors.notes?.message}>
            <Textarea id="contact-notes" rows={3} aria-invalid={!!errors.notes} aria-describedby="contact-notes-message" {...register("notes")} />
          </FormField>
          <Button type="submit" className="h-11 rounded-full" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {editing ? "Save changes" : `Add ${noun}`}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export default ContactFormSheet;
