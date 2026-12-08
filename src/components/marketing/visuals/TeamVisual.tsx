const STAFF = [
  { initials: "NO", name: "Nkechi Okafor", role: "Owner", access: "Everything" },
  { initials: "TB", name: "Tunde Bello", role: "Manager", access: "Sales, stock, reports" },
  { initials: "AI", name: "Amaka Ibe", role: "Cashier", access: "Sales only" },
];

/** Illustration: staff with roles, and a line from the activity log. */
const TeamVisual = () => {
  return (
    <div className="w-full max-w-sm rounded-2xl bg-card p-5 text-left shadow-xl shadow-black/10">
      <p className="text-xs text-muted-foreground">Team</p>
      <ul className="mt-4 grid gap-3">
        {STAFF.map((person) => (
          <li key={person.name} className="flex items-center gap-3 text-sm">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-medium text-accent-foreground">
              {person.initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate">{person.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{person.access}</span>
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs">{person.role}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 border-t pt-4 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Amaka</span> recorded sale SAL-000412 · 2:41pm
      </p>
    </div>
  );
};

export default TeamVisual;
