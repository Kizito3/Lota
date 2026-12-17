"use server";

import { ensureProfile } from "@/features/account/data";
import { requireMembership } from "@/features/businesses/data";
import { SITE_URL } from "@/constants";
import { runAction } from "@/library/actions";
import { AppError } from "@/library/db/errors";
import { withUser } from "@/library/db/pool";
import { checkRateLimit } from "@/library/rate-limit";
import { createInviteToken, hashInviteToken } from "./token";
import { changeRoleSchema, inviteStaffSchema, inviteTokenSchema } from "./validation";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

export async function inviteStaffAction({ businessId, ...input }: InviteStaffParams): Promise<ActionResult<InviteLink>> {
  return runAction(async (user) => {
    checkRateLimit({ name: "invite-staff", key: user.id, limit: 30, windowMs: HOUR_MS });
    const body = inviteStaffSchema.parse(input);
    const { token, hash } = createInviteToken();

    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, ["owner"]);
      await db.query(`select app.create_staff_invitation($1, $2, $3::member_role, $4)`, [businessId, body.email, body.role, hash]);
      return { url: `${SITE_URL}/join/${token}`, email: body.email };
    });
  });
}

export async function revokeInvitationAction({ businessId, invitationId }: RevokeInvitationParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, ["owner"]);
      await db.query(`select app.revoke_staff_invitation($1, $2)`, [businessId, invitationId]);
      return { id: invitationId };
    });
  });
}

export async function changeMemberRoleAction({ businessId, memberId, ...input }: ChangeMemberRoleParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    const body = changeRoleSchema.parse(input);
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, ["owner"]);
      await db.query(`select app.change_member_role($1, $2, $3::member_role)`, [businessId, memberId, body.role]);
      return { id: memberId };
    });
  });
}

export async function setMemberActiveAction({ businessId, memberId, active }: SetMemberActiveParams): Promise<ActionResult<{ id: string }>> {
  return runAction(async (user) => {
    return withUser(user.id, async (db) => {
      await requireMembership(db, user.id, businessId, ["owner"]);
      await db.query(`select app.set_member_active($1, $2, $3)`, [businessId, memberId, active]);
      return { id: memberId };
    });
  });
}

/** Joins the business behind an invitation link. The signed-in email must be the one invited. */
export async function acceptInvitationAction(token: string): Promise<ActionResult<{ slug: string }>> {
  return runAction(async (user) => {
    checkRateLimit({ name: "accept-invite", key: user.id, limit: 10, windowMs: HOUR_MS });
    const parsed = inviteTokenSchema.safeParse(token);
    if (!parsed.success) throw new AppError("This invitation link is not valid.");

    return withUser(user.id, async (db) => {
      await ensureProfile(db, user);
      const { rows } = await db.query<{ slug: string }>(`select app.accept_staff_invitation($1) as slug`, [hashInviteToken(parsed.data)]);
      const slug = rows[0]?.slug;
      if (!slug) throw new AppError("Could not join the business.");
      return { slug };
    });
  });
}
