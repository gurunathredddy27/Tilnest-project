export const proxyBomLibrary = {
  electronics_smart_meter: {
    name: "Electronics - Smart Meter",
    averageUnitWeightKg: 1.2,
    materials: [
      { materialName: "Plastics", percentage: 0.35, materialEmissionFactor: 2.5 },
      { materialName: "Metals", percentage: 0.45, materialEmissionFactor: 3.2 },
      { materialName: "Electronics", percentage: 0.2, materialEmissionFactor: 8.5 },
    ],
  },
  electronics_laptop: {
    name: "Electronics - Laptop",
    averageUnitWeightKg: 2.0,
    materials: [
      { materialName: "Aluminium", percentage: 0.25, materialEmissionFactor: 8.2 },
      { materialName: "Plastics", percentage: 0.2, materialEmissionFactor: 2.5 },
      { materialName: "Lithium Battery", percentage: 0.15, materialEmissionFactor: 12.0 },
      { materialName: "PCB / Electronics", percentage: 0.3, materialEmissionFactor: 10.5 },
      { materialName: "Glass (Display)", percentage: 0.1, materialEmissionFactor: 1.4 },
    ],
  },
  electronics_smartphone: {
    name: "Electronics - Smartphone",
    averageUnitWeightKg: 0.2,
    materials: [
      { materialName: "Aluminium", percentage: 0.2, materialEmissionFactor: 8.2 },
      { materialName: "Glass", percentage: 0.25, materialEmissionFactor: 1.4 },
      { materialName: "Plastics", percentage: 0.15, materialEmissionFactor: 2.5 },
      { materialName: "PCB / Electronics", percentage: 0.25, materialEmissionFactor: 10.5 },
      { materialName: "Lithium Battery", percentage: 0.15, materialEmissionFactor: 12.0 },
    ],
  },
  furniture_office_desk: {
    name: "Furniture - Office Desk",
    averageUnitWeightKg: 25.0,
    materials: [
      { materialName: "Steel", percentage: 0.55, materialEmissionFactor: 1.85 },
      { materialName: "Wood (MDF)", percentage: 0.35, materialEmissionFactor: 1.1 },
      { materialName: "Plastics", percentage: 0.1, materialEmissionFactor: 2.5 },
    ],
  },
  clothing_cotton_shirt: {
    name: "Clothing - Cotton Shirt",
    averageUnitWeightKg: 0.25,
    materials: [
      { materialName: "Cotton", percentage: 0.85, materialEmissionFactor: 5.8 },
      { materialName: "Polyester", percentage: 0.1, materialEmissionFactor: 3.4 },
      { materialName: "Metal (Buttons)", percentage: 0.05, materialEmissionFactor: 1.85 },
    ],
  },
  chemicals_cleaning: {
    name: "Chemicals - Cleaning Product",
    averageUnitWeightKg: 1.0,
    materials: [
      { materialName: "Surfactants", percentage: 0.2, materialEmissionFactor: 4.2 },
      { materialName: "Water", percentage: 0.7, materialEmissionFactor: 0.0003 },
      { materialName: "Fragrance / Additives", percentage: 0.1, materialEmissionFactor: 3.8 },
    ],
  },
  packaging_cardboard_box: {
    name: "Packaging - Cardboard Box",
    averageUnitWeightKg: 1.5,
    materials: [
      { materialName: "Corrugated Cardboard", percentage: 0.9, materialEmissionFactor: 0.8 },
      { materialName: "Adhesive Tape", percentage: 0.05, materialEmissionFactor: 3.2 },
      { materialName: "Ink / Print", percentage: 0.05, materialEmissionFactor: 2.0 },
    ],
  },
  industrial_pump: {
    name: "Industrial - Water Pump",
    averageUnitWeightKg: 15.0,
    materials: [
      { materialName: "Cast Iron", percentage: 0.5, materialEmissionFactor: 1.5 },
      { materialName: "Stainless Steel", percentage: 0.3, materialEmissionFactor: 3.8 },
      { materialName: "Rubber Seals", percentage: 0.1, materialEmissionFactor: 2.5 },
      { materialName: "Copper Winding", percentage: 0.1, materialEmissionFactor: 4.0 },
    ],
  },
} as const;

export type ProxyBomKey = keyof typeof proxyBomLibrary;
