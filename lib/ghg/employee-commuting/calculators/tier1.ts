import type { Tier1Input, EmployeeResult, CommuteMode } from "../types";
import { STANDARD_WORKING_DAYS, WTW_EF } from "../constants";
import { prorationMultiplier } from "../utils/proration";
import { getPostcodeGridEF } from "../utils/grid-ef";
import { calcWFH } from "../utils/wfh-splitter";
import { efService } from "@/lib/ghg/ef-service";

export type Tier1Result = {
  employeeResults: EmployeeResult[];
  totalCommuteEmissions: number;
  totalWFHEmissions: number;
  totalEmissions: number;
  totalValidResponses: number;
  extrapolationFactor: number;
  responseRate: number;
  responseRateLow: boolean;
  metadata: any;
};

async function getWTWEF(mode: string, efOverrides?: Record<string, number>): Promise<number> {
  const override = efOverrides?.["COMMUTE_WTW_EF"];
  if (override !== undefined) return override;
  const factor = await efService.getFactor({ category: "VEHICLE_DISTANCE", subcategory: mode, region: "GLOBAL", gas: "CO2e" });
  return factor?.value ?? (WTW_EF[mode as keyof typeof WTW_EF] || 0);
}

export async function calculateTier1(input: Tier1Input, monthsActive: number, efOverrides?: Record<string, number>): Promise<Tier1Result> {
  const pr = prorationMultiplier(monthsActive);
  const headcount = input.totalCompanyHeadcount || 1;

  const employeeResults: EmployeeResult[] = [];
  let sumCommute = 0;
  let sumWFH = 0;
  let validCount = 0;

  for (const emp of input.employees || []) {
    const commuteDays = Math.min(emp.commutingDaysPerYear || 0, STANDARD_WORKING_DAYS);
    const wfhDays = Math.min(emp.wfhDaysPerYear || 0, STANDARD_WORKING_DAYS);
    const distance = emp.oneWayDistanceKm || 0;
    const mode = emp.transportMode || "CAR";
    const occupants = Math.max(emp.carpoolOccupants || 1, 1);
    const gridEF = await getPostcodeGridEF(emp.homePostcode || "", efOverrides);

    const rawEF = await getWTWEF(mode, efOverrides);

    const commuteEmissions = mode === "CARPOOL"
      ? (distance * 2 * commuteDays * rawEF) / occupants
      : distance * 2 * commuteDays * rawEF;

    const wfhResult = input.isFullyRemote
      ? calcWFH(STANDARD_WORKING_DAYS, emp.wfhHeatingSource, gridEF, efOverrides)
      : calcWFH(wfhDays, emp.wfhHeatingSource, gridEF, efOverrides);

    const employeeEmissions = commuteEmissions + wfhResult.total;
    const validated = commuteDays > 0 || wfhDays > 0 || input.isFullyRemote;

    employeeResults.push({
      commuteEmissions,
      wfhEmissions: wfhResult.total,
      totalEmissions: employeeEmissions,
      wfhITCoolingEmissions: wfhResult.itCooling,
      wfhHeatingEmissions: wfhResult.heating,
      validated,
      metadata: {
        transportMode: mode,
        oneWayDistanceKm: distance,
        commutingDaysPerYear: commuteDays,
        carpoolOccupants: occupants,
        wfhDaysPerYear: input.isFullyRemote ? STANDARD_WORKING_DAYS : wfhDays,
        homePostcode: emp.homePostcode,
        wfhHeatingSource: emp.wfhHeatingSource,
        gridEF,
        rawWTW_EF: rawEF,
      },
    });

    sumCommute += commuteEmissions;
    sumWFH += wfhResult.total;
    if (validated) validCount++;
  }

  const totalValidResponses = validCount;
  const responseRate = headcount > 0 ? totalValidResponses / headcount : 0;
  const extrapolationFactor = totalValidResponses > 0 ? headcount / totalValidResponses : 1;
  const rawTotal = (sumCommute + sumWFH) * pr;
  const totalEmissions = rawTotal * extrapolationFactor;

  return {
    employeeResults,
    totalCommuteEmissions: sumCommute * pr * extrapolationFactor,
    totalWFHEmissions: sumWFH * pr * extrapolationFactor,
    totalEmissions,
    totalValidResponses,
    extrapolationFactor,
    responseRate,
    responseRateLow: responseRate < 0.15,
    metadata: {
      totalCompanyHeadcount: headcount,
      isFullyRemote: input.isFullyRemote,
      totalSurveyResponses: input.employees.length,
      totalValidResponses,
      responseRate,
      extrapolationFactor,
      prorationMultiplier: pr,
      standardWorkingDays: STANDARD_WORKING_DAYS,
    },
  };
}
