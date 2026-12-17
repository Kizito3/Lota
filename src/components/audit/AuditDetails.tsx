interface Props {
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}

const hidden = new Set(["id", "slug"]);

function label(key: string): string {
  const text = key.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "none";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** The recorded details of an entry, as a list. Shows what changed when there is a before and after. */
const AuditDetails = ({ before, after }: Props) => {
  const keys = Object.keys(after ?? before ?? {}).filter((key) => !hidden.has(key));
  const rows = keys
    .map((key) => ({ key, was: before?.[key], now: after?.[key] }))
    .filter((row) => !before || !after || JSON.stringify(row.was) !== JSON.stringify(row.now));
  if (rows.length === 0) return null;

  return (
    <details className="text-sm">
      <summary className="w-fit cursor-pointer text-muted-foreground underline-offset-4 hover:underline">Details</summary>
      <dl className="mt-2 grid gap-1">
        {rows.map((row) => (
          <div key={row.key} className="flex flex-wrap gap-x-3">
            <dt className="text-muted-foreground">{label(row.key)}</dt>
            <dd>{before && after ? `${show(row.was)} → ${show(row.now)}` : show(row.now ?? row.was)}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
};

export default AuditDetails;
