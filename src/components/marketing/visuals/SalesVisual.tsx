const ITEMS = [
  { name: "Golden Penny Semovita 2kg", qty: "2 × ₦3,800", total: "₦7,600" },
  { name: "Peak Milk 400g tin", qty: "3 × ₦2,900", total: "₦8,700" },
  { name: "Mamador Oil 1L", qty: "1 × ₦4,200", total: "₦4,200" },
];

/** Illustration: a sale receipt split across two payment methods. */
const SalesVisual = () => {
  return (
    <div className="w-full max-w-sm rounded-2xl bg-card p-5 text-left shadow-xl shadow-black/10">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Receipt SAL-000412</span>
        <span>Today, 2:41pm</span>
      </div>
      <ul className="mt-4 grid gap-3">
        {ITEMS.map((item) => (
          <li key={item.name} className="flex items-start justify-between gap-3 text-sm">
            <span>
              {item.name}
              <span className="block text-xs text-muted-foreground">{item.qty}</span>
            </span>
            <span className="tabular-nums">{item.total}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm font-medium">
        <span>Total</span>
        <span className="tabular-nums">₦20,500</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-accent px-3 py-1 text-accent-foreground">Transfer ₦15,000</span>
        <span className="rounded-full bg-secondary px-3 py-1">Cash ₦5,500</span>
      </div>
    </div>
  );
};

export default SalesVisual;
