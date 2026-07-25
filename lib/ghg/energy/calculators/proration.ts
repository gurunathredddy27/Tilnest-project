import type { ProrationResult } from "../types";

function parseDateSafe(dateStr: string): Date | null {
  if (!dateStr || typeof dateStr !== "string") return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  if (isNaN(d.getTime())) return null;
  return d;
}

function getFYRange(financialYear: string) {
  const year = Number(financialYear?.replace("FY", "") || 2026);
  if (isNaN(year) || year < 2000 || year > 2100) return null;
  return {
    start: new Date(`${year - 1}-07-01`),
    end: new Date(`${year}-06-30`),
  };
}

function deriveFYFromDate(date: Date): string {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0=Jan … 6=Jul
  const fyYear = month >= 6 ? year + 1 : year;
  return `FY${fyYear}`;
}

export function calculateProration(
  billingStartDate: string,
  billingEndDate: string,
  financialYear: string
): ProrationResult {
  const start = parseDateSafe(billingStartDate);
  const end = parseDateSafe(billingEndDate);
  if (!start || !end) {
    return { totalDays: 0, proratedDays: 0, factor: 1 };
  }

  // Derive FY from billing start date so the proration always uses
  // the correct financial year for the billing period, regardless of
  // the company-level FY setting.
  const effectiveFY = deriveFYFromDate(start);
  const fy = getFYRange(effectiveFY);
  if (!fy) {
    return { totalDays: 0, proratedDays: 0, factor: 1 };
  }

  const overlapStart = new Date(Math.max(start.getTime(), fy.start.getTime()));
  const overlapEnd = new Date(Math.min(end.getTime(), fy.end.getTime()));

  const MS_PER_DAY = 1000 * 60 * 60 * 24;
  const diffMs = end.getTime() - start.getTime();
  const totalDays = diffMs >= 0 ? Math.ceil(diffMs / MS_PER_DAY) + 1 : 0;

  const overlapMs = overlapEnd.getTime() - overlapStart.getTime();
  const proratedDays = overlapEnd >= overlapStart && overlapMs >= 0
    ? Math.ceil(overlapMs / MS_PER_DAY) + 1
    : 0;

  const factor = totalDays > 0 ? proratedDays / totalDays : 1;

  return { totalDays, proratedDays, factor };
}
