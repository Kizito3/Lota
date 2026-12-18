import "server-only";
import { z } from "zod";
import { BILLING_INTERVALS } from "@/library/billing-intervals";

export const checkoutSchema = z.object({
  planCode: z.enum(["starter", "growth", "business"], { error: "Choose a plan." }),
  interval: z.enum(BILLING_INTERVALS, { error: "Choose how often to pay." }),
});

export const referenceSchema = z
  .string()
  .regex(/^[A-Za-z0-9_.=-]{6,100}$/, "This payment reference is not valid.");
