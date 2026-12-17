import Link from "next/link";
import { CalendarDays, Search, TrendingDown, Wallet } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/library/date";
import { formatMoney } from "@/library/money";
import { cn } from "@/library/utils";
import DeleteExpenseButton from "./DeleteExpenseButton";
import ExpenseFormDialog from "./ExpenseFormDialog";

interface Props {
  business: Business;
  data: ExpensePage;
  summary: ExpensesSummary;
  categories: ExpenseCategory[];
  filters: { q: string; categoryId: string; from: string; to: string };
}

const fieldClass =
  "h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

const METHOD_LABELS: Record<ExpenseMethod, string> = { cash: "Cash", bank_transfer: "Transfer", pos: "POS", other: "Other" };

const Expenses = ({ business, data, summary, categories, filters }: Props) => {
  const base = `/app/${business.slug}/expenses`;
  const money = (value: string) => formatMoney(value, business.currency);
  const filtered = !!(filters.q || filters.categoryId || filters.from || filters.to);

  const paging = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) paging.set(key, value);

  const month = Number(summary.monthTotal);
  const last = Number(summary.lastMonthTotal);
  const change = last > 0 ? Math.round(((month - last) / last) * 100) : null;
  const biggest = Number(summary.monthByCategory[0]?.total ?? 0);

  const cards = [
    { label: "Spent today", value: money(summary.todayTotal), icon: CalendarDays },
    { label: "Spent this month", value: money(summary.monthTotal), icon: Wallet, note: change === null ? null : `${change >= 0 ? "Up" : "Down"} ${Math.abs(change)}% on last month` },
    { label: "Spent last month", value: money(summary.lastMonthTotal), icon: TrendingDown },
  ];

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Expenses</h1>
          <p className="text-muted-foreground">Rent, fuel, salaries and everything else you spend to run the business.</p>
        </div>
        <ExpenseFormDialog businessId={business.id} categories={categories} today={summary.today} />
      </div>

      <dl className="grid gap-3 sm:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, note }) => (
          <div key={label} className="flex items-center gap-4 rounded-2xl border bg-card p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-xl font-medium tabular-nums">{value}</dd>
              {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
            </div>
          </div>
        ))}
      </dl>

      {summary.monthByCategory.length > 0 ? (
        <section aria-labelledby="breakdown-heading" className="grid gap-3 rounded-2xl border bg-card p-5">
          <h2 id="breakdown-heading" className="font-medium">
            Where this month&apos;s money went
          </h2>
          <ul className="grid gap-3">
            {summary.monthByCategory.map((item) => (
              <li key={item.categoryId} className="grid gap-1">
                <div className="flex justify-between gap-3 text-sm">
                  <span>{item.name}</span>
                  <span className="font-medium tabular-nums">{money(item.total)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${biggest > 0 ? Math.max(2, (Number(item.total) / biggest) * 100) : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <form action={base} method="get" role="search" className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_10rem_10rem_auto]">
        <label className="relative block sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search expenses</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" name="q" defaultValue={filters.q} placeholder="Search descriptions" className={cn(fieldClass, "pl-9")} />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select name="category" defaultValue={filters.categoryId} className={fieldClass}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted-foreground">From</span>
          <input type="date" name="from" defaultValue={filters.from} className={fieldClass} />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted-foreground">To</span>
          <input type="date" name="to" defaultValue={filters.to} className={fieldClass} />
        </label>
        <div className="flex items-end gap-2">
          <Button type="submit" className="h-11 flex-1 rounded-full px-5 lg:flex-none">
            Filter
          </Button>
          {filtered ? (
            <Link href={base} className={cn(buttonVariants({ variant: "ghost" }), "h-11 rounded-full px-4")}>
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {data.expenses.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">{filtered ? "No expenses match these filters" : "No expenses yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {filtered ? "Try different dates, or clear the filters." : "Record your first expense to see where the money goes."}
          </p>
        </div>
      ) : (
        <>
          <p className="-mb-4 text-sm text-muted-foreground" aria-live="polite">
            {data.total} {data.total === 1 ? "expense" : "expenses"}
            {filtered ? `, adding up to ${money(data.filteredTotal)}` : ""}
          </p>
          <ul className="grid gap-3">
            {data.expenses.map((expense) => (
              <li key={expense.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border bg-card p-4">
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <span className="font-medium">{expense.description}</span>
                  <span className="text-sm text-muted-foreground">
                    {expense.categoryName} · {formatDate(expense.expenseDate)} ·{" "}
                    {expense.method === "other" ? (expense.methodLabel ?? "Other") : METHOD_LABELS[expense.method]}
                    {expense.recordedByName ? ` · ${expense.recordedByName}` : ""}
                  </span>
                </div>
                <span className="w-28 text-right font-medium tabular-nums">{money(expense.amount)}</span>
                <span className="flex items-center">
                  <ExpenseFormDialog businessId={business.id} categories={categories} today={summary.today} expense={expense} />
                  <DeleteExpenseButton businessId={business.id} expenseId={expense.id} description={expense.description} />
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <Pagination page={data.page} pageCount={data.pageCount} basePath={base} query={paging.toString()} previousLabel="Previous" nextLabel="Next" />
    </div>
  );
};

export default Expenses;
