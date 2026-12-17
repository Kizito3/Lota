/** A Nigerian number written for wa.me links: "0803 111 2222" and "+234 803 111 2222" both become "2348031112222". */
export function toWhatsAppNumber(phone: string): string | null {
  const digits = phone.replace(/[^\d]/g, "");
  if (/^0[789][01]\d{8}$/.test(digits)) return `234${digits.slice(1)}`;
  if (/^234[789][01]\d{8}$/.test(digits)) return digits;
  return null;
}
