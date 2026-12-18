"use server";

import { requireMembership } from "@/features/businesses/data";
import { SITE_URL } from "@/constants";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { checkRateLimit } from "@/library/rate-limit";
import { cancelProviderSubscription, createCheckout, verifyCheckout } from "./data";
import { checkoutSchema, referenceSchema } from "./validation";

const HOUR_MS = 60 * 60 * 1000;

async function businessSlug(db: Parameters<typeof requireMembership>[0], businessId: string): Promise<string> {
  const { rows } = await db.query<{ slug: string }>(`select slug from businesses where id = $1`, [businessId]);
  if (!rows[0]) throw new AppError("Business not found.");
  return rows[0].slug;
}

/** Starts a Paystack checkout for a plan and returns the page to send the owner to. */
export async function startCheckoutAction({ businessId, ...input }: StartCheckoutParams): Promise<ActionResult<CheckoutLink>> {
  return runAction(async (user) => {
    checkRateLimit({ name: "start-checkout", key: user.id, limit: 20, windowMs: HOUR_MS });
    const body = checkoutSchema.parse(input);

    const slug = await withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, ["owner"]);
      return businessSlug(db, businessId);
    });

    const url = await createCheckout({ businessId, slug, email: user.email, planCode: body.planCode, interval: body.interval, siteUrl: SITE_URL });
    return { url };
  });
}

/** Called when the owner returns from Paystack: confirms the payment and unlocks the plan. */
export async function verifyCheckoutAction({ businessId, reference }: VerifyCheckoutParams): Promise<ActionResult<CheckoutResult>> {
  return runAction(async (user) => {
    checkRateLimit({ name: "verify-checkout", key: user.id, limit: 60, windowMs: HOUR_MS });
    const parsed = referenceSchema.parse(reference);

    await withUser(user.id, (db) => requireMembership(db, user.id, businessId, ["owner"]));
    return { paid: await verifyCheckout(businessId, parsed) };
  });
}

/** Stops the automatic charge. Access continues until the end of the period already paid for. */
export async function cancelSubscriptionAction({ businessId }: CancelSubscriptionParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    checkRateLimit({ name: "cancel-subscription", key: user.id, limit: 10, windowMs: HOUR_MS });
    await withUser(user.id, (db) => requireMembership(db, user.id, businessId, ["owner"]));
    await cancelProviderSubscription(businessId);
    return { id: businessId };
  });
}
