import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/constants";
import { formatDate } from "@/library/date";
import CancelInvitationButton from "./CancelInvitationButton";
import InviteStaffDialog from "./InviteStaffDialog";
import MemberControls from "./MemberControls";

interface Props {
  business: Pick<Business, "id" | "plan">;
  team: TeamData;
}

const Team = ({ business, team }: Props) => {
  const full = team.maxStaff !== null && team.seatsUsed >= team.maxStaff;

  return (
    <div className="grid max-w-4xl gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Team</h1>
          <p className="text-muted-foreground">
            {team.maxStaff !== null
              ? `${team.seatsUsed} of ${team.maxStaff} staff accounts used on the ${business.plan?.name ?? "current"} plan.`
              : `${team.seatsUsed} staff accounts.`}
          </p>
        </div>
        <InviteStaffDialog businessId={business.id} disabled={full} />
      </div>
      {full ? (
        <p role="status" className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
          You have used every staff account on your plan. Switch someone off, cancel an invitation, or upgrade to invite more.
        </p>
      ) : null}

      <section aria-labelledby="members" className="grid gap-3">
        <h2 id="members" className="font-display text-2xl">People with access</h2>
        <ul className="grid gap-3">
          {team.members.map((member) => (
            <li key={member.id} className="grid gap-3 rounded-2xl border bg-card p-4 sm:flex sm:items-center sm:justify-between">
              <div className="grid min-w-0 gap-0.5">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {member.name}
                  {member.isYou ? <span className="text-sm font-normal text-muted-foreground">(you)</span> : null}
                  {member.status === "deactivated" ? (
                    <Badge variant="secondary" className="rounded-full">Access off</Badge>
                  ) : null}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {member.email} · joined {formatDate(member.joinedAt)}
                </p>
              </div>
              {member.role === "owner" ? (
                <Badge className="w-fit rounded-full">{ROLE_LABELS.owner}</Badge>
              ) : (
                <MemberControls businessId={business.id} member={member} />
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="invitations" className="grid gap-3">
        <h2 id="invitations" className="font-display text-2xl">Waiting to join</h2>
        {team.invitations.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">No invitations waiting.</p>
        ) : (
          <ul className="grid gap-3">
            {team.invitations.map((invitation) => (
              <li key={invitation.id} className="grid gap-3 rounded-2xl border bg-card p-4 sm:flex sm:items-center sm:justify-between">
                <div className="grid min-w-0 gap-0.5">
                  <p className="truncate font-medium">{invitation.email}</p>
                  <p className="text-sm text-muted-foreground">
                    {ROLE_LABELS[invitation.role]} · {invitation.expired ? "link expired" : `link expires ${formatDate(invitation.expiresAt)}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <InviteStaffDialog
                    businessId={business.id}
                    initial={{ email: invitation.email, role: invitation.role }}
                    triggerLabel="New link"
                    variant="outline"
                  />
                  <CancelInvitationButton businessId={business.id} invitationId={invitation.id} email={invitation.email} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default Team;
