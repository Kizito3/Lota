import "server-only";
import { cache } from "react";
import { requireUser } from "@/library/auth/session";
import { withUser } from "@/library/db/pool";
import { ensureProfile, loadAccount } from "./data";

/** The signed-in user's profile and the businesses they belong to. Creates the profile on first call. */
export const getAccount = cache(async (): Promise<Account> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    // A "view as" transaction is read-only, and the profile is the account owner's to create.
    if (!user.viewedBy) await ensureProfile(db, user);
    return loadAccount(db, user.id);
  });
});
