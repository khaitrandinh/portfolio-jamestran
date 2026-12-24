export function formatCount(from: number, to: number, t: number, decimals: number): string {
  const c = Math.min(1, Math.max(0, t));
  if (c >= 1) return to.toFixed(decimals);
  const e = 1 - Math.pow(1 - c, 3);
  return (from + (to - from) * e).toFixed(decimals);
}
