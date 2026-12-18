import "server-only";
import { z } from "zod";

export const sendMessageSchema = z.object({
  businessId: z.uuid(),
  message: z.string().trim().min(1, "Type a message first.").max(1000, "Keep your message under 1,000 characters."),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) }))
    .max(12)
    .default([]),
});

export const confirmSchema = z.object({
  businessId: z.uuid(),
  tool: z.enum(["add_product", "add_customer", "add_expense"]),
  body: z.record(z.string(), z.unknown()),
});
