export type ProductEmissionFactor = {
  productName: string;
  category: string;
  emissionFactorKgCO2ePerUnit: number;
  unit: string;
  source: string;
};

const productFactors: ProductEmissionFactor[] = [
  { productName: "Laptop", category: "electronics", emissionFactorKgCO2ePerUnit: 180, unit: "unit", source: "EPA" },
  { productName: "Smartphone", category: "electronics", emissionFactorKgCO2ePerUnit: 55, unit: "unit", source: "EPA" },
  { productName: "Desktop Computer", category: "electronics", emissionFactorKgCO2ePerUnit: 350, unit: "unit", source: "EPA" },
  { productName: "Monitor", category: "electronics", emissionFactorKgCO2ePerUnit: 250, unit: "unit", source: "EPA" },
  { productName: "Printer", category: "electronics", emissionFactorKgCO2ePerUnit: 65, unit: "unit", source: "EPA" },
  { productName: "Tablet", category: "electronics", emissionFactorKgCO2ePerUnit: 80, unit: "unit", source: "EPA" },
  { productName: "Server", category: "electronics", emissionFactorKgCO2ePerUnit: 800, unit: "unit", source: "EPA" },
  { productName: "Router", category: "electronics", emissionFactorKgCO2ePerUnit: 30, unit: "unit", source: "EPA" },
  { productName: "Desk Chair", category: "furniture", emissionFactorKgCO2ePerUnit: 70, unit: "unit", source: "DEFRA" },
  { productName: "Office Desk", category: "furniture", emissionFactorKgCO2ePerUnit: 120, unit: "unit", source: "DEFRA" },
  { productName: "Filing Cabinet", category: "furniture", emissionFactorKgCO2ePerUnit: 90, unit: "unit", source: "DEFRA" },
  { productName: "Whiteboard", category: "furniture", emissionFactorKgCO2ePerUnit: 40, unit: "unit", source: "DEFRA" },
  { productName: "Safety Helmet", category: "ppe", emissionFactorKgCO2ePerUnit: 3.5, unit: "unit", source: "DEFRA" },
  { productName: "Work Gloves", category: "ppe", emissionFactorKgCO2ePerUnit: 0.8, unit: "unit", source: "DEFRA" },
  { productName: "High-Vis Vest", category: "ppe", emissionFactorKgCO2ePerUnit: 1.2, unit: "unit", source: "DEFRA" },
  { productName: "Cardboard Box", category: "packaging", emissionFactorKgCO2ePerUnit: 1.2, unit: "unit", source: "DEFRA" },
  { productName: "Plastic Bottle", category: "packaging", emissionFactorKgCO2ePerUnit: 0.08, unit: "unit", source: "DEFRA" },
  { productName: "Pallet", category: "packaging", emissionFactorKgCO2ePerUnit: 8.5, unit: "unit", source: "DEFRA" },
];

export function getProductEmissionFactor(
  itemCategory: string
): ProductEmissionFactor | null {
  const match = productFactors.find(
    (f) =>
      f.productName.toLowerCase() === itemCategory.toLowerCase() ||
      f.category.toLowerCase() === itemCategory.toLowerCase()
  );
  return match || null;
}

export function getAllProductEmissionFactors(): ProductEmissionFactor[] {
  return productFactors;
}
