"use server";

import { runAction } from "@/library/actions";
import { withUser } from "@/library/db/pool";
import { AppError } from "@/library/db/errors";
import { checkRateLimit } from "@/library/rate-limit";
import { ensureProfile } from "@/features/account/data";
import { fetchBusiness, requireMembership } from "./data";
import { createBusinessSchema, updateBusinessSchema } from "./validation";

const HOUR_MS = 60 * 60 * 1000;

export async function createBusinessAction(input: CreateBusinessBody): Promise<ActionResult<Business>> {
  return runAction(async (user) => {
    checkRateLimit({ name: "create-business", key: user.id, limit: 5, windowMs: HOUR_MS });
    const body = createBusinessSchema.parse(input);

    return withUser(user.id, async (db) => {
      await ensureProfile(db, user);
      const { rows } = await db.query<{ id: string }>(
        `select app.create_business($1, $2, $3, $4, $5, $6, $7, $8) as id`,
        [body.name, body.category, body.phone, body.address, body.city, body.state, body.currency, body.email],
      );
      const id = rows[0]?.id;
      if (!id) throw new AppError("Could not create the business.");
      return fetchBusiness(db, id, "owner");
    });
  });
}

export async function updateBusinessAction({
  businessId,
  body: input,
}: UpdateBusinessParams): Promise<ActionResult<Business>> {
  return runAction(async (user) => {
    const body = updateBusinessSchema.parse(input);

    return withUser(user.id, async (db) => {
      const role = await requireMembership(db, user.id, businessId, ["owner"]);
      const before = await fetchBusiness(db, businessId, role);
      await db.query(
        `update businesses set
           name = coalesce($2, name),
           category = coalesce($3, category),
           phone = coalesce($4, phone),
           address = coalesce($5, address),
           city = case when $6::boolean then $7 else city end,
           state = case when $8::boolean then $9 else state end,
           email = case when $10::boolean then $11 else email end,
           allow_negative_stock = coalesce($12, allow_negative_stock)
         where id = $1`,
        [
          businessId,
          body.name ?? null,
          body.category ?? null,
          body.phone ?? null,
          body.address ?? null,
          body.city !== undefined,
          body.city ?? null,
          body.state !== undefined,
          body.state ?? null,
          body.email !== undefined,
          body.email ?? null,
          body.allowNegativeStock ?? null,
        ],
      );
      const after = await fetchBusiness(db, businessId, role);
      await db.query(
        `insert into audit_logs (business_id, actor_id, action, entity_type, entity_id, before_data, after_data)
         values ($1, $2, 'business.updated', 'business', $1, $3, $4)`,
        [businessId, user.id, JSON.stringify(before), JSON.stringify(after)],
      );
      return after;
    });
  });
}

export async function completeOnboardingAction(businessId: string): Promise<ActionResult<Business>> {
  return runAction(async (user) => {
    return withUser(user.id, async (db) => {
      const role = await requireMembership(db, user.id, businessId, ["owner"]);
      await db.query(
        `update businesses set onboarding_completed_at = coalesce(onboarding_completed_at, now()) where id = $1`,
        [businessId],
      );
      return fetchBusiness(db, businessId, role);
    });
  });
}
