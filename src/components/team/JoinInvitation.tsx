import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ROLE_LABELS } from "@/constants";
import { cn } from "@/library/utils";
import AcceptInvitation from "./AcceptInvitation";

interface Props {
  token: string;
  invite: InvitePreview;
  /** The email of the signed-in user, or null when signed out. */
  signedInAs: string | null;
}

const PROBLEMS: Record<Exclude<InvitePreview["state"], "open">, string> = {
  expired: "This invitation has expired. Ask the owner to send you a new one.",
  used: "This invitation has already been used.",
  cancelled: "This invitation was cancelled. Ask the owner to send you a new one.",
};

/** What someone sees at an invitation link: the offer, and how to take it. */
const JoinInvitation = ({ token, invite, signedInAs }: Props) => {
  const next = `/join/${token}`;
  const wrongAccount = signedInAs !== null && signedInAs !== invite.email;

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="font-display text-4xl tracking-tight">Join {invite.businessName}</h1>
        {invite.state === "open" ? (
          <p className="text-sm text-muted-foreground">
            You have been invited as {ROLE_LABELS[invite.role].toLowerCase()}. This invitation is for {invite.email}.
          </p>
        ) : (
          <p role="alert" className="text-sm text-destructive">
            {PROBLEMS[invite.state]}
          </p>
        )}
      </div>

      {invite.state !== "open" ? null : signedInAs === null ? (
        <div className="grid gap-3">
          <Link href={`/login?next=${next}`} className={cn(buttonVariants(), "h-12 rounded-full text-base")}>
            Sign in to join
          </Link>
          <Link href={`/register?next=${next}`} className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-full text-base")}>
            Create an account
          </Link>
          <p className="text-sm text-muted-foreground">Use {invite.email} so the invitation matches your account.</p>
        </div>
      ) : wrongAccount ? (
        <p role="alert" className="text-sm text-destructive">
          You are signed in as {signedInAs}, but this invitation is for {invite.email}. Sign out, then sign in with {invite.email}.
        </p>
      ) : (
        <AcceptInvitation token={token} businessName={invite.businessName} />
      )}
    </div>
  );
};

export default JoinInvitation;
