const DEBTORS = [
  { name: "Mrs Adebayo", since: "Owing since 12 Nov", amount: "₦45,000" },
  { name: "Emeka Stores", since: "Owing since 28 Nov", amount: "₦38,500" },
  { name: "Halima Yusuf", since: "Owing since 3 Dec", amount: "₦12,000" },
];

/** Illustration: customers who owe money, with a reminder action. */
const DebtVisual = () => {
  return (
    <div className="w-full max-w-sm rounded-2xl bg-card p-5 text-left shadow-xl shadow-black/10">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">Customers owe you</p>
          <p className="mt-1 font-display text-3xl">₦95,500</p>
        </div>
        <span className="rounded-full bg-secondary px-3 py-1 text-xs">3 customers</span>
      </div>
      <ul className="mt-4 grid gap-3">
        {DEBTORS.map((debtor) => (
          <li key={debtor.name} className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm">
            <span>
              {debtor.name}
              <span className="block text-xs text-muted-foreground">{debtor.since}</span>
            </span>
            <span className="font-medium tabular-nums">{debtor.amount}</span>
          </li>
        ))}
      </ul>
      <span className="mt-4 flex h-10 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
        Send reminder on WhatsApp
      </span>
    </div>
  );
};

export default DebtVisual;
