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

/** A stock quantity such as "12.500" shown as "12.5" (up to 3 decimal places, no trailing zeros). */
export function formatQuantity(value: string | number): string {
  const amount = typeof value === "number" ? value : Number(value);
  return new Intl.NumberFormat("en-NG", { maximumFractionDigits: 3 }).format(Number.isFinite(amount) ? amount : 0);
}

// Exact money arithmetic for the sale screen. Amounts are whole kobo (₦1 = 100 kobo) in BigInt,
// so cart totals add up to the same figure the database computes, with no floating-point drift.

/** "1000.5" -> 100050 (kobo). Returns null for anything that is not an amount with up to 2 decimals. */
export function toKobo(value: string): bigint | null {
  const text = value.trim();
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(text)) return null;
  const [naira, fraction = ""] = text.split(".");
  return BigInt(naira) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
}

/** 100050 (kobo) -> "1000.50", the form the server accepts. */
export function fromKobo(kobo: bigint): string {
  const negative = kobo < BigInt(0);
  const abs = negative ? -kobo : kobo;
  return `${negative ? "-" : ""}${abs / BigInt(100)}.${String(abs % BigInt(100)).padStart(2, "0")}`;
}

/** price × quantity in kobo, rounded to the nearest kobo like the database does. */
export function lineKobo(priceKobo: bigint, quantity: string): bigint {
  const text = quantity.trim();
  if (!/^\d{1,9}(\.\d{1,3})?$/.test(text)) return BigInt(0);
  const [whole, fraction = ""] = text.split(".");
  const milli = BigInt(whole) * BigInt(1000) + BigInt(fraction.padEnd(3, "0"));
  return (priceKobo * milli + BigInt(500)) / BigInt(1000);
}

/** Formats a kobo amount as naira for display. */
export function formatKobo(kobo: bigint, currency = "NGN"): string {
  return formatMoney(fromKobo(kobo), currency, 2);
}

/** A percentage of an amount in kobo, e.g. 7.5% of 24001.00, rounded to the nearest kobo like the database does. */
export function percentKobo(kobo: bigint, rate: string): bigint | null {
  const text = rate.trim();
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text) || Number(text) > 100) return null;
  const [whole, fraction = ""] = text.split(".");
  const hundredths = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
  return (kobo * hundredths + BigInt(5000)) / BigInt(10000);
}
