/**
 * Formats an API money value (a decimal string such as "9500.00") for display.
 * Values stay strings until here so no precision is lost on the way.
 */
export function formatMoney(value: string | number, currency = "NGN", fractionDigits = 2): string {
  const amount = typeof value === "number" ? value : Number(value);
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat("en-NG").format(value);
}
