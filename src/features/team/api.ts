import "server-only";
import { cache } from "react";
import { requireMembership } from "@/features/businesses/data";
import { requireUser } from "@/library/auth/session";
import { queryPublic, withUser } from "@/library/db/pool";
import { hashInviteToken } from "./token";
import { inviteTokenSchema } from "./validation";

export const getTeam = cache(async (businessId: string): Promise<TeamData> => {
  const user = await requireUser();
  return withUser(user.id, async (db) => {
    await requireMembership(db, user.id, businessId, ["owner"]);

    const [members, invitations, plan] = await Promise.all([
      db.query<TeamMember>(
        `select m.id, pr.full_name as name, pr.email, m.role, m.status, m.joined_at as "joinedAt", (m.user_id = $2) as "isYou"
         from business_members m join profiles pr on pr.id = m.user_id
         where m.business_id = $1
         order by (m.role = 'owner') desc, m.status, pr.full_name`,
        [businessId, user.id],
      ),
      db.query<TeamInvitation>(
        `select id, email, role, created_at as "createdAt", expires_at as "expiresAt", (expires_at <= now()) as expired
         from staff_invitations
         where business_id = $1 and accepted_at is null and revoked_at is null
         order by created_at desc`,
        [businessId],
      ),
      db.query<{ maxStaff: number | null }>(
        `select p.max_staff as "maxStaff" from subscriptions s join plans p on p.code = s.plan_code where s.business_id = $1`,
        [businessId],
      ),
    ]);

    const seatsUsed =
      members.rows.filter((member) => member.status === "active").length + invitations.rows.filter((invite) => !invite.expired).length;
    return { members: members.rows, invitations: invitations.rows, maxStaff: plan.rows[0]?.maxStaff ?? null, seatsUsed };
  });
});

/** The invitation behind a link, or null when the link is not one of ours. The token is the only key. */
export const getInvitePreview = cache(async (token: string): Promise<InvitePreview | null> => {
  if (!inviteTokenSchema.safeParse(token).success) return null;

  const rows = await queryPublic<{
    businessName: string;
    role: StaffRole;
    email: string;
    acceptedAt: string | null;
    revokedAt: string | null;
    expired: boolean;
  }>(
    `select b.name as "businessName", i.role, i.email, i.accepted_at as "acceptedAt", i.revoked_at as "revokedAt",
            (i.expires_at <= now()) as expired
     from staff_invitations i join businesses b on b.id = i.business_id
     where i.token_hash = $1`,
    [hashInviteToken(token)],
  );
  const row = rows[0];
  if (!row) return null;

  const state = row.revokedAt ? "cancelled" : row.acceptedAt ? "used" : row.expired ? "expired" : "open";
  return { businessName: row.businessName, role: row.role, email: row.email, state };
});
