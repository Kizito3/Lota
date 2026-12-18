import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/library/date";
import UserActions from "./UserActions";

const ACTION_LABELS: Record<AdminUserEvent["action"], string> = {
  suspend: "Suspended",
  unsuspend: "Restored",
  view: "Viewed their account",
};

const UserDetails = ({ user }: { user: AdminUserDetail }) => (
  <div className="grid max-w-4xl gap-8">
    <div className="grid gap-3">
      <Link href="/admin/users" className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        All users
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-4xl tracking-tight break-all">{user.name}</h1>
        {user.suspension ? (
          <Badge variant="destructive" className="rounded-full">
            Suspended
          </Badge>
        ) : null}
      </div>
      <p className="break-all text-muted-foreground">
        <a href={`mailto:${user.email}`} className="underline underline-offset-4">
          {user.email}
        </a>
        {user.phone ? ` · ${user.phone}` : ""}
        {user.joinedAt ? ` · Joined ${formatDate(user.joinedAt)}` : ""}
      </p>
      <p className="text-sm text-muted-foreground">Marketing email: {user.marketingOptIn ? "agreed" : "not agreed"}</p>
      {user.suspension ? (
        <p className="text-sm">
          Suspended {formatDate(user.suspension.since)}: {user.suspension.reason}
        </p>
      ) : null}
    </div>

    {user.isAdmin ? (
      <p className="text-sm text-muted-foreground">Super admins cannot be viewed or suspended.</p>
    ) : (
      <UserActions
        userId={user.id}
        suspended={!!user.suspension}
        canView={user.businesses.some((business) => business.onboardingCompleted)}
      />
    )}

    <section aria-labelledby="businesses-heading" className="grid gap-3">
      <h2 id="businesses-heading" className="text-xl font-semibold">
        Businesses
      </h2>
      {user.businesses.length === 0 ? (
        <p className="text-muted-foreground">None yet.</p>
      ) : (
        <ul className="grid gap-3">
          {user.businesses.map((business) => (
            <li key={business.id} className="rounded-2xl border bg-card p-4">
              <p className="font-medium">{business.name}</p>
              <p className="text-sm text-muted-foreground capitalize">
                {business.role}
                {business.planName ? ` · ${business.planName} plan, ${business.planStatus?.replace("_", " ")}` : ""}
                {business.onboardingCompleted ? "" : " · setup not finished"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>

    {user.history.length > 0 ? (
      <section aria-labelledby="history-heading" className="grid gap-3">
        <h2 id="history-heading" className="text-xl font-semibold">
          Admin history
        </h2>
        <ul className="grid gap-2 text-sm">
          {user.history.map((event) => (
            <li key={event.id} className="text-muted-foreground">
              <span className="text-foreground">{ACTION_LABELS[event.action]}</span> · {formatDate(event.at)}
              {event.by ? ` · ${event.by}` : ""}
              {event.detail ? ` · ${event.detail}` : ""}
            </li>
          ))}
        </ul>
      </section>
    ) : null}
  </div>
);

export default UserDetails;
