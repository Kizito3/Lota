"use server";

import { createCustomerAction } from "@/features/customers/actions";
import { createExpenseAction } from "@/features/expenses/actions";
import { createProductAction } from "@/features/products/actions";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { checkRateLimit } from "@/library/rate-limit";
import { runConversation } from "./conversation";
import { startMessage } from "./data";
import { confirmSchema, sendMessageSchema } from "./validation";

const MINUTE_MS = 60 * 1000;

/** Sends one message to the assistant. Counts against the Business plan's monthly allowance. */
export async function sendAssistantMessageAction(input: SendAssistantMessageParams): Promise<ActionResult<AssistantReply>> {
  return runAction(async (user) => {
    checkRateLimit({ name: "assistant", key: user.id, limit: 20, windowMs: MINUTE_MS });
    const params = sendMessageSchema.parse(input);

    const { context, remaining } = await startMessage(user.id, params.businessId);
    const { reply, proposals } = await runConversation({ userId: user.id, context, history: params.history, message: params.message });
    return { reply, proposals, remaining };
  });
}

/**
 * Saves a record the assistant prepared, once the user has confirmed it. It goes through the same
 * action as the normal form, so the same checks, plan limits and permissions apply.
 */
export async function confirmProposalAction(input: ConfirmProposalParams): Promise<ActionResult<ConfirmedProposal>> {
  return runAction(async () => {
    const { businessId, tool, body } = confirmSchema.parse(input);

    switch (tool) {
      case "add_product": {
        const result = await createProductAction({ businessId, body: body as unknown as CreateProductParams["body"] });
        if (!result.success) throw new AppError(result.message);
        return { message: `Added ${result.data.name} to your products.` };
      }
      case "add_customer": {
        const result = await createCustomerAction({ businessId, body: body as unknown as CreateCustomerParams["body"] });
        if (!result.success) throw new AppError(result.message);
        return { message: `Added ${result.data.name} to your customers.` };
      }
      case "add_expense": {
        const result = await createExpenseAction({ businessId, body: body as unknown as CreateExpenseParams["body"] });
        if (!result.success) throw new AppError(result.message);
        return { message: "Expense recorded." };
      }
    }
  });
}
