import { unwrapAction } from "@/library/action-result";
import { setMarketingOptInAction } from "./actions";

export async function setMarketingOptIn(optIn: boolean) {
  return unwrapAction(await setMarketingOptInAction(optIn));
}
