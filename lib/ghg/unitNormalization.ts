export type NormalizedUnits = {
  normalizedQuantityKg: number | null;
  normalizedVolumeM3: number | null;
  normalizedDistanceKm: number | null;
  normalizedEnergyKwh: number | null;
};

export function normalizeQuantity(
  value: number,
  unit: string
): NormalizedUnits {
  const numericValue = Number(value);

  if (!numericValue || isNaN(numericValue)) {
    return {
      normalizedQuantityKg: null,
      normalizedVolumeM3: null,
      normalizedDistanceKm: null,
      normalizedEnergyKwh: null,
    };
  }

  switch (unit) {
    case "kg":
      return {
        normalizedQuantityKg: numericValue,
        normalizedVolumeM3: null,
        normalizedDistanceKm: null,
        normalizedEnergyKwh: null,
      };

    case "g":
      return {
        normalizedQuantityKg: numericValue * 0.001,
        normalizedVolumeM3: null,
        normalizedDistanceKm: null,
        normalizedEnergyKwh: null,
      };

    case "lb":
      return {
        normalizedQuantityKg: numericValue * 0.453592,
        normalizedVolumeM3: null,
        normalizedDistanceKm: null,
        normalizedEnergyKwh: null,
      };

    case "liter":
      return {
        normalizedQuantityKg: null,
        normalizedVolumeM3: numericValue * 0.001,
        normalizedDistanceKm: null,
        normalizedEnergyKwh: null,
      };

    case "gallon":
      return {
        normalizedQuantityKg: null,
        normalizedVolumeM3: numericValue * 0.00378541,
        normalizedDistanceKm: null,
        normalizedEnergyKwh: null,
      };

    case "kWh":
      return {
        normalizedQuantityKg: null,
        normalizedVolumeM3: null,
        normalizedDistanceKm: null,
        normalizedEnergyKwh: numericValue,
      };

    case "MWh":
      return {
        normalizedQuantityKg: null,
        normalizedVolumeM3: null,
        normalizedDistanceKm: null,
        normalizedEnergyKwh: numericValue * 1000,
      };

    case "km":
      return {
        normalizedQuantityKg: null,
        normalizedVolumeM3: null,
        normalizedDistanceKm: numericValue,
        normalizedEnergyKwh: null,
      };

    case "mile":
      return {
        normalizedQuantityKg: null,
        normalizedVolumeM3: null,
        normalizedDistanceKm: numericValue * 1.60934,
        normalizedEnergyKwh: null,
      };

    default:
      return {
        normalizedQuantityKg: null,
        normalizedVolumeM3: null,
        normalizedDistanceKm: null,
        normalizedEnergyKwh: null,
      };
  }
}