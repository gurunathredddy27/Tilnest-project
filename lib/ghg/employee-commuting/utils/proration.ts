export function prorationMultiplier(monthsActive: number): number {
  return Math.max(0, Math.min(12, monthsActive)) / 12;
}
