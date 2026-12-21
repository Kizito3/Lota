import { AlertTriangle, BarChart3, LayoutDashboard, Package, ReceiptText, Users } from "lucide-react";

const NAV = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Sales", icon: ReceiptText },
  { label: "Products", icon: Package },
  { label: "Customers", icon: Users },
  { label: "Reports", icon: BarChart3 },
];

const WEEK = [
  { day: "Mon", height: "h-[46%]" },
  { day: "Tue", height: "h-[62%]" },
  { day: "Wed", height: "h-[38%]" },
  { day: "Thu", height: "h-[74%]" },
  { day: "Fri", height: "h-[88%]" },
  { day: "Sat", height: "h-full" },
  { day: "Sun", height: "h-[30%]" },
];

const RECENT = [
  { number: "SAL-000412", method: "Transfer", amount: "₦24,500" },
  { number: "SAL-000411", method: "Cash", amount: "₦8,200" },
  { number: "SAL-000410", method: "POS", amount: "₦61,750" },
  { number: "SAL-000409", method: "Part paid", amount: "₦15,000" },
];

/**
 * An illustration of the LOTA dashboard for the home page. The figures are examples.
 * It always uses the desktop layout, scaled to fit. Phones get a narrower (40rem) version of it,
 * so it is scaled down less and stays readable.
 */
const ProductPreview = () => {
  return (
    <figure className="@container relative -mx-3 max-w-[60rem] sm:mx-auto sm:w-full">
      <div aria-hidden="true" className="relative aspect-[640/446] sm:aspect-[960/430]">
        <div className="absolute top-0 left-0 w-[40rem] origin-top-left overflow-hidden rounded-[1.25rem] border bg-card text-left shadow-2xl shadow-primary/15 [transform:scale(tan(atan2(100cqw,40rem)))] sm:w-[60rem] sm:[transform:scale(tan(atan2(100cqw,60rem)))]">
          <div className="flex items-center gap-1.5 border-b px-4 py-3">
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
            <span className="ml-3 truncate rounded-full bg-secondary px-3 py-1 text-[11px] text-muted-foreground">
              lota.com.ng/app/mama-nkechi-provisions
            </span>
          </div>

          <div className="grid grid-cols-[9rem_minmax(0,1fr)] sm:grid-cols-[11rem_minmax(0,1fr)]">
            <div className="flex flex-col gap-1 border-r p-3">
              <p className="mb-2 px-2 text-xs font-medium">Mama Nkechi Provisions</p>
              {NAV.map(({ label, icon: Icon, active }) => (
                <span
                  key={label}
                  className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs ${active ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground"}`}
                >
                  <Icon className="size-3.5" />
                  {label}
                </span>
              ))}
            </div>

            <div className="grid gap-4 p-5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] text-muted-foreground">Today, Saturday</p>
                  <p className="font-display text-2xl">Good afternoon, Nkechi</p>
                </div>
                <span className="rounded-full bg-primary px-3 py-1.5 text-[11px] font-medium text-primary-foreground">
                  + New sale
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border p-3">
                  <p className="text-[11px] text-muted-foreground">Sales today</p>
                  <p className="mt-1 text-lg font-medium tabular-nums">₦486,500</p>
                  <p className="text-[11px] text-success">38 sales · up 12% on last Saturday</p>
                </div>
                <div className="rounded-xl border p-3">
                  <p className="text-[11px] text-muted-foreground">Customers owe you</p>
                  <p className="mt-1 text-lg font-medium tabular-nums">₦112,000</p>
                  <p className="text-[11px] text-muted-foreground">7 customers</p>
                </div>
                <div className="rounded-xl border border-warning/30 bg-warning/5 p-3">
                  <p className="flex items-center gap-1 text-[11px] text-warning">
                    <AlertTriangle className="size-3" /> Low stock
                  </p>
                  <p className="mt-1 text-lg font-medium">4 products</p>
                  <p className="text-[11px] text-muted-foreground">Peak Milk 400g, Golden Penny…</p>
                </div>
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div className="rounded-xl border p-3">
                  <p className="text-[11px] text-muted-foreground">Revenue this week</p>
                  <div className="mt-3 flex h-28 items-end gap-2">
                    {WEEK.map((bar) => (
                      <div key={bar.day} className="flex h-full flex-1 flex-col items-center gap-1">
                        <span className="flex w-full flex-1 items-end">
                          <span className={`w-full rounded-md bg-gradient-to-t from-primary to-success/60 ${bar.height}`} />
                        </span>
                        <span className="text-[10px] text-muted-foreground">{bar.day}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border p-3">
                  <p className="text-[11px] text-muted-foreground">Recent sales</p>
                  <ul className="mt-2 grid gap-2">
                    {RECENT.map((sale) => (
                      <li key={sale.number} className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate">{sale.number}</span>
                        <span className="whitespace-nowrap rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                          {sale.method}
                        </span>
                        <span className="font-medium tabular-nums">{sale.amount}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="sr-only">
        The LOTA dashboard: today&apos;s sales, money customers owe, low-stock products, a
        weekly revenue chart and recent sales.
      </figcaption>
    </figure>
  );
};

export default ProductPreview;
