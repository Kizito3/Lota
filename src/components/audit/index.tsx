import Link from "next/link";
import Pagination from "@/components/ui/Pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AUDIT_AREAS, auditLabel } from "@/features/audit/labels";
import { formatDateTime } from "@/library/date";
import AuditDetails from "./AuditDetails";

interface Props {
  business: Pick<Business, "slug">;
  data: AuditPage;
  people: AuditPerson[];
  filters: { area: string; actor: string; from: string; to: string };
}

const selectClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

const ENTITY_PATHS: Record<string, string> = {
  sale: "sales",
  invoice: "invoices",
  product: "inventory",
  customer: "customers",
  supplier: "suppliers",
  purchase_order: "purchases",
};

const Activity = ({ business, data, people, filters }: Props) => {
  const base = `/app/${business.slug}/activity`;
  const filtered = Object.values(filters).some(Boolean);
  const paging = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) paging.set(key, value);

  return (
    <div className="grid max-w-4xl grid-cols-1 gap-8">
      <div className="grid gap-1">
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Activity log</h1>
        <p className="text-muted-foreground">Who did what, and when. Entries cannot be edited or deleted.</p>
      </div>

      <form action={base} method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-1 text-sm">
          What
          <select name="area" defaultValue={filters.area} className={selectClass}>
            <option value="">Everything</option>
            {AUDIT_AREAS.map((area) => (
              <option key={area.value} value={area.value}>
                {area.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Who
          <select name="actor" defaultValue={filters.actor} className={selectClass}>
            <option value="">Anyone</option>
            {people.map((person) => (
              <option key={person.userId} value={person.userId}>
                {person.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          From
          <Input type="date" name="from" defaultValue={filters.from} className="h-11" />
        </label>
        <label className="grid gap-1 text-sm">
          To
          <Input type="date" name="to" defaultValue={filters.to} className="h-11" />
        </label>
        <div className="flex gap-3 sm:col-span-2 lg:col-span-4">
          <Button type="submit" className="h-11 rounded-full px-5">
            Show activity
          </Button>
          {filtered ? (
            <Link href={base} className="inline-flex h-11 items-center px-3 text-sm underline underline-offset-4">
              Clear filters
            </Link>
          ) : null}
        </div>
      </form>

      {data.entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">{filtered ? "Nothing matches" : "No activity yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered ? "Try different filters." : "Sales, stock changes, payments and team changes will show here."}
          </p>
        </div>
      ) : (
        <ol className="grid gap-3">
          {data.entries.map((entry) => {
            const path = ENTITY_PATHS[entry.entityType];
            const href = path && entry.entityId ? `/app/${business.slug}/${path}/${entry.entityId}` : null;
            return (
              <li key={entry.id} className="grid gap-2 rounded-2xl border bg-card p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-medium">
                    {href ? (
                      <Link href={href} className="underline-offset-4 hover:underline">
                        {auditLabel(entry.action)}
                      </Link>
                    ) : (
                      auditLabel(entry.action)
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">By {entry.actorName ?? "the system"}</p>
                <AuditDetails before={entry.beforeData} after={entry.afterData} />
              </li>
            );
          })}
        </ol>
      )}

      <Pagination page={data.page} pageCount={data.pageCount} basePath={base} query={paging.toString()} previousLabel="Newer" nextLabel="Older" />
    </div>
  );
};

export default Activity;
