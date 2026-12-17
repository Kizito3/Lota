import "server-only";
import { z } from "zod";

export const checkoutSchema = z.object({
  planCode: z.enum(["starter", "growth", "business"], { error: "Choose a plan." }),
});

export const referenceSchema = z
  .string()
  .regex(/^[A-Za-z0-9_.=-]{6,100}$/, "This payment reference is not valid.");
