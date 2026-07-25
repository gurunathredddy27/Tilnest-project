export const GWP_CH4 = 28;
export const GWP_N2O = 265;

export const FUEL_PRICE_PER_LITRE = 1.5;
export const ENGINE_FUEL_RATE = 0.25;

export const GRID_EF = 0.5;
export const GRID_WTT_FACTOR = 0.12;

export const FOSSIL_WTT_FACTOR = 0.2;
export const BIOGENIC_WTT_FACTOR = 0.05;

export const VEHICLE_DISTANCE_WTT_FACTORS: Record<string, number> = {
  Car: 0.040,
  SUV: 0.050,
  Van: 0.058,
  Truck: 0.160,
  "Light Truck": 0.070,
  "Heavy Truck": 0.160,
  Bus: 0.130,
};
