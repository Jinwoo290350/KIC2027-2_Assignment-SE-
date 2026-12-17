const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const precise = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

const TRILLION = 1e12; // ล้านล้าน

/** Baht without satang. Extreme plans (100% for 50 years) get short text that still fits. */
export function baht(n: number): string {
  if (n >= 1000 * TRILLION) return 'เกิน 1,000 ล้านล้าน';
  if (n >= TRILLION) return `${precise.format(n / TRILLION)} ล้านล้าน`;
  return whole.format(n);
}

/** For showing what the user typed, so 7.5 stays 7.5. */
export const plain = (n: number) => precise.format(n);

/** For axis and line-end labels: 250,000 / 1.04 ล้าน / 1,882 ล้าน. Absurdly large values use 1.6e+27. */
export function short(n: number): string {
  if (n >= 1000 * TRILLION) return n.toExponential(1);
  if (n >= TRILLION) return `${whole.format(n / TRILLION)} ล้านล้าน`;
  if (n >= 1e9) return `${whole.format(n / 1e6)} ล้าน`;
  if (n >= 1e6) return `${precise.format(n / 1e6)} ล้าน`;
  return whole.format(n);
}
