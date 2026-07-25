export type AssetClass =
  | "LISTED_EQUITY"
  | "CORP_BONDS"
  | "BUSINESS_LOANS"
  | "UNLISTED_EQUITY"
  | "PROJECT_FINANCE"
  | "CRE"
  | "MORTGAGES"
  | "MOTOR_VEHICLE"
  | "UOP"
  | "SECURITIZATION"
  | "SOVEREIGN"
  | "SUB_SOVEREIGN";

export type InsuranceType =
  | "COMMERCIAL_LINES"
  | "PROJECT_INSURANCE"
  | "PERSONAL_MOTOR"
  | "TREATY_REINSURANCE_A"
  | "TREATY_REINSURANCE_B";

export type DQDataSource =
  | "VERIFIED_EMISSIONS"
  | "METERED_ENERGY"
  | "UNVERIFIED_EMISSIONS"
  | "UNVERIFIED_PRIMARY_ENERGY"
  | "PHYSICAL_OUTPUT"
  | "REVENUE_EEIO"
  | "ASSET_EEIO";

export type AssetValidationTag =
  | "STANDARD"
  | "CASH_EQUIVALENTS"
  | "SHORT_POSITION"
  | "DERIVATIVE"
  | "OUT_OF_SCOPE";

// ─── PCAF DQ Scoring (1–5) ─────────────────────────────────────────────
export function getDQScore(source: DQDataSource, insuranceType?: InsuranceType): number {
  if (insuranceType === "COMMERCIAL_LINES" && source === "ASSET_EEIO") return 4;

  switch (source) {
    case "VERIFIED_EMISSIONS":
    case "METERED_ENERGY":
      return 1;
    case "UNVERIFIED_EMISSIONS":
    case "UNVERIFIED_PRIMARY_ENERGY":
      return 2;
    case "PHYSICAL_OUTPUT":
      return 3;
    case "REVENUE_EEIO":
      return 4;
    case "ASSET_EEIO":
      return 5;
    default:
      return 5;
  }
}

// ─── High-Risk Industry Check ──────────────────────────────────────────
const HIGH_RISK_SECTORS = [
  "OIL_GAS",
  "MINING",
  "TRANSPORTATION",
  "CONSTRUCTION",
  "MATERIALS",
];

export function isHighRiskSector(sectorCode: string): boolean {
  return HIGH_RISK_SECTORS.includes(sectorCode);
}

// ─── Avoided Emissions Firewall ────────────────────────────────────────
export function applyAvoidedEmissionsFirewall(
  avoidedEmissionsCO2e: number
): { blocked: boolean; outsideOfScopesCO2e: number } {
  if (avoidedEmissionsCO2e < 0) {
    return { blocked: true, outsideOfScopesCO2e: avoidedEmissionsCO2e };
  }
  return { blocked: false, outsideOfScopesCO2e: 0 };
}

// ─── Asset Validation ──────────────────────────────────────────────────
export function validateAsset(
  assetType: string,
  isCashEquivalent?: boolean,
  isShortPosition?: boolean,
  isDerivative?: boolean
): { tag: AssetValidationTag; emissionsCO2e: number; outOfScopeNote?: string } {
  if (isCashEquivalent) {
    return { tag: "CASH_EQUIVALENTS", emissionsCO2e: 0, outOfScopeNote: "Cash / Cash Equivalents — 0 tCO₂e" };
  }
  if (isShortPosition || isDerivative) {
    return {
      tag: "OUT_OF_SCOPE",
      emissionsCO2e: 0,
      outOfScopeNote: "Out of Scope per PCAF — Short Positions & Derivatives excluded from Category 15",
    };
  }
  return { tag: "STANDARD", emissionsCO2e: 0 };
}

// ─── Financed Emissions — 10 Asset Classes ─────────────────────────────
export function calculateListedEquityAndCorpBonds(
  outstanding: number,
  evic: number,
  investeeScope1: number,
  investeeScope2: number,
  investeeScope3: number
): { attributionFactor: number; financedEmissions: number; scope1_2: number; scope3: number } {
  const attribution = evic > 0 ? outstanding / evic : 0;
  const scope1_2 = attribution * (investeeScope1 + investeeScope2);
  const scope3 = attribution * investeeScope3;
  return { attributionFactor: attribution, financedEmissions: scope1_2 + scope3, scope1_2, scope3 };
}

export function calculateBusinessLoansAndUnlistedEquity(
  outstanding: number,
  totalEquityDebt: number,
  investeeScope1: number,
  investeeScope2: number,
  investeeScope3: number
): { attributionFactor: number; financedEmissions: number; scope1_2: number; scope3: number } {
  const attribution = totalEquityDebt > 0 ? outstanding / totalEquityDebt : 0;
  const scope1_2 = attribution * (investeeScope1 + investeeScope2);
  const scope3 = attribution * investeeScope3;
  return { attributionFactor: attribution, financedEmissions: scope1_2 + scope3, scope1_2, scope3 };
}

export function calculateProjectFinance(
  outstanding: number,
  totalEquityDebt: number,
  projectEmissions: number
): { attributionFactor: number; financedEmissions: number } {
  const attribution = totalEquityDebt > 0 ? outstanding / totalEquityDebt : 0;
  return { attributionFactor: attribution, financedEmissions: attribution * projectEmissions };
}

export function calculateCRE(
  outstanding: number,
  propertyValue: number,
  buildingEmissions: number,
  propertyValueType?: "ORIGINATION" | "LATEST_ASSESSED"
): { attributionFactor: number; financedEmissions: number; propertyValueType: string } {
  const attribution = propertyValue > 0 ? outstanding / propertyValue : 0;
  return {
    attributionFactor: attribution,
    financedEmissions: attribution * buildingEmissions,
    propertyValueType: propertyValueType || "LATEST_ASSESSED",
  };
}

export const calculateMortgages = calculateCRE;

export function calculateMotorVehicle(
  outstanding: number,
  vehicleValueAtOrigination: number,
  vehicleEmissions: number
): { attributionFactor: number; financedEmissions: number } {
  const attribution = vehicleValueAtOrigination > 0 ? outstanding / vehicleValueAtOrigination : 0;
  return { attributionFactor: attribution, financedEmissions: attribution * vehicleEmissions };
}

export function calculateUoP(
  investorOutstanding: number,
  uopEquityDebt: number,
  assetAttributionFactors: { factor: number; emissions: number }[]
): { attributionFactor: number; financedEmissions: number } {
  const baseAttribution = uopEquityDebt > 0 ? investorOutstanding / uopEquityDebt : 0;
  let total = 0;
  for (const aaf of assetAttributionFactors) {
    total += aaf.factor * aaf.emissions;
  }
  return { attributionFactor: baseAttribution, financedEmissions: baseAttribution * total };
}

export function calculateSecuritization(
  collateralEmissions: number,
  poolAttributionFactor: number,
  trancheAttributionFactor: number,
  investmentAmount: number,
  trancheSize: number
): { financedEmissions: number; poolEmissions: number; trancheEmissions: number } {
  const poolEmissions = collateralEmissions * poolAttributionFactor;
  const trancheEmissions = poolEmissions * trancheAttributionFactor;
  const investmentEmissions = trancheSize > 0 ? (investmentAmount / trancheSize) * trancheEmissions : 0;
  return { financedEmissions: investmentEmissions, poolEmissions, trancheEmissions };
}

export function calculateSovereign(
  exposure: number,
  pppAdjustedGDP: number,
  sovereignProductionEmissions: number,
  sovereignConsumptionEmissions: number,
  baseYearOfGDP?: number
): {
  attributionFactor: number;
  productionBased: number;
  consumptionBased: number;
  baseYear: number | undefined;
} {
  const attribution = pppAdjustedGDP > 0 ? exposure / pppAdjustedGDP : 0;
  return {
    attributionFactor: attribution,
    productionBased: attribution * sovereignProductionEmissions,
    consumptionBased: attribution * sovereignConsumptionEmissions,
    baseYear: baseYearOfGDP,
  };
}

// ─── Facilitated Emissions (Capital Markets) ───────────────────────────
export function calculateFacilitatedEmissions(
  isLeadArranger: boolean,
  facilitatedAmount: number,
  companyValue: number,
  annualEmissions: number
): { facilitatedEmissions: number; weightingFactor: number } {
  if (!isLeadArranger) return { facilitatedEmissions: 0, weightingFactor: 0 };
  const attribution = companyValue > 0 ? facilitatedAmount / companyValue : 0;
  const facilitatedEmissions = attribution * annualEmissions * 0.33;
  return { facilitatedEmissions, weightingFactor: 0.33 };
}

// ─── Insurance-Associated Emissions ────────────────────────────────────
export function calculateCommercialLines(
  premium: number,
  customerRevenue: number,
  companyEmissions: number
): { insuranceEmissions: number } {
  const attribution = customerRevenue > 0 ? premium / customerRevenue : 0;
  return { insuranceEmissions: attribution * companyEmissions };
}

export function calculateProjectInsurance(
  premium: number,
  totalProjectCost: number,
  projectEmissions: number
): { insuranceEmissions: number } {
  const attribution = totalProjectCost > 0 ? premium / totalProjectCost : 0;
  return { insuranceEmissions: attribution * projectEmissions };
}

export function calculatePersonalMotor(
  specificPremium: number,
  totalVehicleOwnershipCost: number,
  vehicleEmissions: number
): { insuranceEmissions: number } {
  const attribution = totalVehicleOwnershipCost > 0 ? specificPremium / totalVehicleOwnershipCost : 0;
  return { insuranceEmissions: attribution * vehicleEmissions };
}

export function calculateTreatyReinsuranceMethodA(
  cededPremium: number,
  grossPremium: number,
  cedentIAE: number
): { insuranceEmissions: number } {
  const attribution = grossPremium > 0 ? cededPremium / grossPremium : 0;
  return { insuranceEmissions: attribution * cedentIAE };
}

export function calculateTreatyReinsuranceMethodB(
  cededPremium: number,
  averageSectorRevenue: number,
  averageSectorEF: number
): { insuranceEmissions: number } {
  const attribution = averageSectorRevenue > 0 ? cededPremium / averageSectorRevenue : 0;
  return { insuranceEmissions: attribution * averageSectorEF };
}

// ─── Main Orchestrator ────────────────────────────────────────────────
export type InvestmentInput = {
  // Global
  valuationDate: string;
  investeeSectorCode: string;
  assetClass: AssetClass;
  controllingInterest: boolean;

  // Asset validation
  assetValidationTag?: AssetValidationTag;
  isCashEquivalent?: boolean;
  isShortPosition?: boolean;
  isDerivative?: boolean;

  // Avoided emissions
  hasAvoidedEmissions?: boolean;
  avoidedEmissionsCO2e?: number;

  // Facilitator
  isLeadArranger?: boolean;

  // Financed Emissions
  outstandingAmount: number;
  evic?: number;
  totalEquityDebt?: number;
  propertyValue?: number;
  propertyValueType?: "ORIGINATION" | "LATEST_ASSESSED";
  vehicleValueAtOrigination?: number;
  uopEquityDebt?: number;
  assetAttributionFactors?: { factor: number; emissions: number }[];
  collateralEmissions?: number;
  poolAttributionFactor?: number;
  trancheAttributionFactor?: number;
  investmentAmountInTranche?: number;
  trancheSize?: number;
  exposure?: number;
  pppAdjustedGDP?: number;
  baseYearOfGDP?: number;

  // Investee emissions
  investeeScope1: number;
  investeeScope2: number;
  investeeScope3: number;
  buildingEmissions?: number;
  vehicleEmissions?: number;
  projectEmissions?: number;
  sovereignProductionEmissions?: number;
  sovereignConsumptionEmissions?: number;

  // Facilitated
  facilitatedAmount?: number;
  companyValueForFacilitated?: number;
  annualEmissions?: number;

  // Insurance
  insuranceType?: InsuranceType;
  premium?: number;
  customerRevenue?: number;
  companyEmissions?: number;
  totalProjectCost?: number;
  specificPremium?: number;
  totalVehicleOwnershipCost?: number;
  cededPremium?: number;
  grossPremium?: number;
  cedentIAE?: number;
  averageSectorRevenue?: number;
  averageSectorEF?: number;

  // DQ
  dqSource?: DQDataSource;
};

export type InvestmentResult = {
  assetValidation: { tag: AssetValidationTag; emissionsCO2e: number; outOfScopeNote?: string };
  controllingInterest: boolean;
  isHighRisk: boolean;
  financedEmissions: number;
  facilitatedEmissions: number;
  insuranceEmissions: number;
  totalScope3CO2e: number;
  scope1_2: number;
  scope3: number;
  dqScores: { scope1_2: number; scope3: number };
  attributionFactor: number;
  avoidedEmissions: { hasAvoidedEmissions: boolean; blocked: boolean; outsideOfScopesCO2e: number };
  dualDataset?: { productionBased: number; consumptionBased: number; baseYear?: number };
  metadata: Record<string, any>;
};

export function calculateInvestment(input: InvestmentInput): InvestmentResult {
  // 1. Asset Validation
  const validation = validateAsset(
    input.assetClass,
    input.isCashEquivalent,
    input.isShortPosition,
    input.isDerivative
  );

  const result: InvestmentResult = {
    assetValidation: validation,
    controllingInterest: input.controllingInterest,
    isHighRisk: isHighRiskSector(input.investeeSectorCode),
    financedEmissions: 0,
    facilitatedEmissions: 0,
    insuranceEmissions: 0,
    totalScope3CO2e: 0,
    scope1_2: 0,
    scope3: 0,
    dqScores: { scope1_2: 5, scope3: 5 },
    attributionFactor: 0,
    avoidedEmissions: { hasAvoidedEmissions: false, blocked: false, outsideOfScopesCO2e: 0 },
    metadata: {},
  };

  // If cash equivalents or out of scope, return zero
  if (validation.tag !== "STANDARD") {
    return result;
  }

  // If controlling interest → bypass PCAF, 100% of Scope 1 & 2 go to direct inventory
  if (input.controllingInterest) {
    result.scope1_2 = input.investeeScope1 + input.investeeScope2;
    result.totalScope3CO2e = 0;
    result.metadata.bypassPCAF = true;
    result.metadata.directInventoryEmissions = result.scope1_2;
    return result;
  }

  // Determine which scopes to calculate
  const calcScope3 = isHighRiskSector(input.investeeSectorCode);
  const investeeS1 = input.investeeScope1 || 0;
  const investeeS2 = input.investeeScope2 || 0;
  const investeeS3 = input.investeeScope3 || 0;
  const outstanding = input.outstandingAmount || 0;

  // 2. Calculate Financed Emissions by asset class
  switch (input.assetClass) {
    case "LISTED_EQUITY":
    case "CORP_BONDS": {
      const le = calculateListedEquityAndCorpBonds(outstanding, input.evic || 0, investeeS1, investeeS2, calcScope3 ? investeeS3 : 0);
      result.financedEmissions = le.financedEmissions;
      result.scope1_2 = le.scope1_2;
      result.scope3 = le.scope3;
      result.attributionFactor = le.attributionFactor;
      result.metadata.assetClassLabel = "Listed Equity & Corp Bonds";
      break;
    }
    case "BUSINESS_LOANS":
    case "UNLISTED_EQUITY": {
      const bl = calculateBusinessLoansAndUnlistedEquity(outstanding, input.totalEquityDebt || 0, investeeS1, investeeS2, calcScope3 ? investeeS3 : 0);
      result.financedEmissions = bl.financedEmissions;
      result.scope1_2 = bl.scope1_2;
      result.scope3 = bl.scope3;
      result.attributionFactor = bl.attributionFactor;
      result.metadata.assetClassLabel = "Business Loans & Unlisted Equity";
      break;
    }
    case "PROJECT_FINANCE": {
      const pf = calculateProjectFinance(outstanding, input.totalEquityDebt || 0, input.projectEmissions || 0);
      result.financedEmissions = pf.financedEmissions;
      result.attributionFactor = pf.attributionFactor;
      result.metadata.assetClassLabel = "Project Finance";
      // Avoided emissions
      if (input.hasAvoidedEmissions && input.avoidedEmissionsCO2e !== undefined) {
        const firewall = applyAvoidedEmissionsFirewall(input.avoidedEmissionsCO2e);
        result.avoidedEmissions = {
          hasAvoidedEmissions: true,
          blocked: firewall.blocked,
          outsideOfScopesCO2e: firewall.outsideOfScopesCO2e,
        };
      }
      break;
    }
    case "CRE":
    case "MORTGAGES": {
      const cre = calculateCRE(outstanding, input.propertyValue || 0, input.buildingEmissions || 0, input.propertyValueType);
      result.financedEmissions = cre.financedEmissions;
      result.attributionFactor = cre.attributionFactor;
      result.metadata.propertyValueType = cre.propertyValueType;
      result.metadata.assetClassLabel = input.assetClass === "CRE" ? "Commercial Real Estate" : "Mortgages";
      break;
    }
    case "MOTOR_VEHICLE": {
      const mv = calculateMotorVehicle(outstanding, input.vehicleValueAtOrigination || 0, input.vehicleEmissions || 0);
      result.financedEmissions = mv.financedEmissions;
      result.attributionFactor = mv.attributionFactor;
      result.metadata.assetClassLabel = "Motor Vehicle Loans";
      break;
    }
    case "UOP": {
      const uop = calculateUoP(outstanding, input.uopEquityDebt || 0, input.assetAttributionFactors || []);
      result.financedEmissions = uop.financedEmissions;
      result.attributionFactor = uop.attributionFactor;
      result.metadata.assetClassLabel = "Use of Proceeds";
      break;
    }
    case "SECURITIZATION": {
      const sec = calculateSecuritization(
        input.collateralEmissions || 0,
        input.poolAttributionFactor || 1,
        input.trancheAttributionFactor || 1,
        input.investmentAmountInTranche || outstanding,
        input.trancheSize || 1
      );
      result.financedEmissions = sec.financedEmissions;
      result.metadata.poolEmissions = sec.poolEmissions;
      result.metadata.trancheEmissions = sec.trancheEmissions;
      result.metadata.assetClassLabel = "Securitization";
      break;
    }
    case "SOVEREIGN":
    case "SUB_SOVEREIGN": {
      const sov = calculateSovereign(
        input.exposure || outstanding,
        input.pppAdjustedGDP || 0,
        input.sovereignProductionEmissions || 0,
        input.sovereignConsumptionEmissions || 0,
        input.baseYearOfGDP
      );
      result.financedEmissions = sov.productionBased;
      result.attributionFactor = sov.attributionFactor;
      result.dualDataset = {
        productionBased: sov.productionBased,
        consumptionBased: sov.consumptionBased,
        baseYear: sov.baseYear,
      };
      result.metadata.assetClassLabel = input.assetClass === "SOVEREIGN" ? "Sovereign Debt" : "Sub-Sovereign Debt";
      break;
    }
  }

  // 3. Facilitated Emissions (Capital Markets)
  if (input.isLeadArranger) {
    const fac = calculateFacilitatedEmissions(
      input.isLeadArranger,
      input.facilitatedAmount || 0,
      input.companyValueForFacilitated || 0,
      input.annualEmissions || 0
    );
    result.facilitatedEmissions = fac.facilitatedEmissions;
    result.metadata.facilitatedWeightingFactor = fac.weightingFactor;
  }

  // 4. Insurance-Associated Emissions
  if (input.insuranceType) {
    let insEmissions = 0;
    switch (input.insuranceType) {
      case "COMMERCIAL_LINES":
        insEmissions = calculateCommercialLines(input.premium || 0, input.customerRevenue || 0, input.companyEmissions || 0).insuranceEmissions;
        break;
      case "PROJECT_INSURANCE":
        insEmissions = calculateProjectInsurance(input.premium || 0, input.totalProjectCost || 0, input.projectEmissions || 0).insuranceEmissions;
        break;
      case "PERSONAL_MOTOR":
        insEmissions = calculatePersonalMotor(input.specificPremium || 0, input.totalVehicleOwnershipCost || 0, input.vehicleEmissions || 0).insuranceEmissions;
        break;
      case "TREATY_REINSURANCE_A":
        insEmissions = calculateTreatyReinsuranceMethodA(input.cededPremium || 0, input.grossPremium || 0, input.cedentIAE || 0).insuranceEmissions;
        break;
      case "TREATY_REINSURANCE_B":
        insEmissions = calculateTreatyReinsuranceMethodB(input.cededPremium || 0, input.averageSectorRevenue || 0, input.averageSectorEF || 0).insuranceEmissions;
        break;
    }
    result.insuranceEmissions = insEmissions;
  }

  // 5. Total
  result.totalScope3CO2e = result.financedEmissions + result.facilitatedEmissions + result.insuranceEmissions;

  // 6. DQ Scores
  if (input.dqSource) {
    result.dqScores.scope1_2 = getDQScore(input.dqSource, input.insuranceType);
    result.dqScores.scope3 = getDQScore(input.dqSource, input.insuranceType);
    // If not high-risk, no scope 3 DQ needed
    if (!calcScope3) result.dqScores.scope3 = 0;
  }

  return result;
}
