"use server";

import { z } from "zod";
import { runAction } from "@/library/actions";
import { withUser } from "@/library/db/pool";
import { ensureProfile } from "./data";

/** Records or withdraws the signed-in user's agreement to marketing email. */
export async function setMarketingOptInAction(optIn: boolean): Promise<ActionResult<{ optIn: boolean }>> {
  return runAction(async (user) => {
    const value = z.boolean().parse(optIn);
    await withUser(user.id, async (db) => {
      await ensureProfile(db, user);
      await db.query(
        `update profiles
         set marketing_opt_in_at = case when $2 then coalesce(marketing_opt_in_at, now()) end
         where id = $1`,
        [user.id, value],
      );
    });
    return { optIn: value };
  });
}
