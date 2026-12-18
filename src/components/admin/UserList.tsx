import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/ui/Pagination";
import { formatDate } from "@/library/date";

interface Props {
  result: AdminUserPage;
  search: string;
}

const UserList = ({ result, search }: Props) => (
  <div className="grid max-w-4xl gap-6">
    <div className="grid gap-1">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Users</h1>
      <p className="text-muted-foreground">
        {result.total} {result.total === 1 ? "account" : "accounts"}
        {search ? ` matching “${search}”` : ""}
      </p>
    </div>

    <form role="search" action="/admin/users" className="flex gap-2">
      <label htmlFor="q" className="sr-only">
        Search by name, email or business
      </label>
      <Input id="q" name="q" type="search" defaultValue={search} placeholder="Name, email or business" className="h-11" />
      <Button type="submit" className="h-11 rounded-full px-5">
        Search
      </Button>
    </form>

    {result.users.length === 0 ? (
      <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">Nobody matches.</p>
    ) : (
      <ul className="grid gap-3">
        {result.users.map((user) => (
          <li key={user.id} className="relative flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card p-4 sm:p-5">
            <div className="grid min-w-0 flex-1 gap-1">
              <Link href={`/admin/users/${user.id}`} className="truncate font-medium after:absolute after:inset-0 hover:underline">
                {user.name}
              </Link>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
              <p className="truncate text-sm text-muted-foreground">
                {user.businesses.length ? user.businesses.join(", ") : "No business yet"}
                {user.joinedAt ? ` · Joined ${formatDate(user.joinedAt)}` : ""}
              </p>
            </div>
            {user.isAdmin ? <Badge className="rounded-full">Super admin</Badge> : null}
            {user.suspended ? (
              <Badge variant="destructive" className="rounded-full">
                Suspended
              </Badge>
            ) : null}
          </li>
        ))}
      </ul>
    )}

    <Pagination
      page={result.page}
      pageCount={result.pageCount}
      basePath="/admin/users"
      query={search ? new URLSearchParams({ q: search }).toString() : undefined}
    />
  </div>
);

export default UserList;
