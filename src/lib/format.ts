export function formatMoney(amount: number, currency = "KES"): string {
  return `${currency} ${Number(amount || 0).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/**
 * Extracts the tax portion from a tax-inclusive total.
 * Formula: tax = total - (total / (1 + rate / 100))
 */
export function extractInclusiveTax(total: number, taxRate: number): number {
  if (!taxRate || taxRate <= 0 || total <= 0) return 0;
  return Number((total - total / (1 + taxRate / 100)).toFixed(2));
}