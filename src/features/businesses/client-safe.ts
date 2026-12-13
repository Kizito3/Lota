import { unwrapAction } from "@/library/action-result";
import { completeOnboardingAction, createBusinessAction, updateBusinessAction } from "./actions";

/** Browser-side wrappers around the business server actions. A failed action throws an `ActionError`. */

export async function createBusiness(body: CreateBusinessBody) {
  return unwrapAction(await createBusinessAction(body));
}

export async function updateBusiness(params: UpdateBusinessParams) {
  return unwrapAction(await updateBusinessAction(params));
}

export async function completeOnboarding(businessId: string) {
  return unwrapAction(await completeOnboardingAction(businessId));
}
