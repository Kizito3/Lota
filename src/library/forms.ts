import { z } from "zod";

/** Name and contact details of a customer or supplier, as typed in the form. */
export const contactFormSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(120, "Keep the name under 120 characters."),
  contactName: z.string().trim().max(120, "Keep this under 120 characters."),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^(\+?234|0)[789][01]\d{8}$/.test(value.replace(/[\s-]/g, "")),
      "Enter a valid Nigerian phone number.",
    ),
  email: z
    .string()
    .trim()
    .refine((value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), "Enter a valid email address."),
  address: z.string().trim().max(300, "Keep the address under 300 characters."),
  notes: z.string().trim().max(1000, "Keep the notes under 1000 characters."),
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;

/** A payment made or received against a balance, as typed in the form. */
export const paymentFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .regex(/^\d{1,12}(\.\d{1,2})?$/, "Enter the amount, e.g. 2500 or 2500.50."),
  reference: z.string().trim().max(120, "Keep the reference under 120 characters."),
  label: z.string().trim().max(60, "Keep this under 60 characters."),
});

export type PaymentFormValues = z.infer<typeof paymentFormSchema>;
