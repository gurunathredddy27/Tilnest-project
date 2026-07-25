export type NationalAverage = {
  commutingEFPerFTE: number;
  wfhEFPerFTE: number;
};

export const NATIONAL_AVERAGES: Record<string, NationalAverage> = {
  UK: { commutingEFPerFTE: 0.35, wfhEFPerFTE: 0.12 },
  US: { commutingEFPerFTE: 0.52, wfhEFPerFTE: 0.15 },
  EU: { commutingEFPerFTE: 0.30, wfhEFPerFTE: 0.10 },
  DEFAULT: { commutingEFPerFTE: 0.35, wfhEFPerFTE: 0.12 },
};

export function getNationalAverages(countryId: string): NationalAverage {
  return NATIONAL_AVERAGES[countryId] || NATIONAL_AVERAGES.DEFAULT;
}
