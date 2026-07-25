import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { computeProjection } from "@/lib/ghg/transition-planning/orchestrator";
import { fetchBaseline, fetchHistorical } from "@/lib/ghg/transition-planning/aggregation";
import { computeActionROI } from "@/lib/ghg/transition-planning/actions/roi";
import { computeActionImpact } from "@/lib/ghg/transition-planning/actions/impact";
import type { ExternalTrendConfig } from "@/lib/ghg/transition-planning/external-trends/types";
const DEFAULT_TRENDS: ExternalTrendConfig[] = [
  {
    type: "GRID_DECARBONIZATION",
    enabled: false,
    intensity: 50,
    customNote: "",
  },
  {
    type: "FLEET_EV_PENETRATION",
    enabled: false,
    intensity: 50,
    customNote: "",
  },
  {
    type: "SUPPLY_CHAIN_MATURATION",
    enabled: false,
    intensity: 50,
    customNote: "",
  },
];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await client.connect();
    const db = client.db("tilnest");

    // Handle external trends save
    if (body._action === "save-trends") {
      const { company, financialYear, trends } = body;
      if (!company || !financialYear || !Array.isArray(trends)) {
        return NextResponse.json(
          { success: false, message: "Missing company, financialYear, or trends" },
          { status: 400 }
        );
      }

      await db.collection("ghg_external_trends").updateOne(
        { company, financialYear },
        { $set: { company, financialYear, trends, updatedAt: new Date() } },
        { upsert: true }
      );

      return NextResponse.json({ success: true });
    }

    if (body._action === "delete") {
      const result = await db.collection("ghg_transition_actions").deleteOne({
        _id: new ObjectId(body.id),
      });
      if (result.deletedCount === 0) {
        return NextResponse.json({ success: false, message: "Record not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true });
    }

    if (body._action === "update") {
      const { id, _action, ...updates } = body;
      if (!id) {
        return NextResponse.json({ success: false, message: "Missing id" }, { status: 400 });
      }

      const existing = await db.collection("ghg_transition_actions").findOne({ _id: new ObjectId(id) });
      const merged = { ...existing, ...updates };

      const RECOMPUTE_FIELDS = new Set([
        "capitalInvestment", "expectedEnergySavingsKwh", "currentUtilityRate",
        "expectedEmissionReductionPct", "type", "targetYear",
        "baselineScope1", "baselineScope2", "baselineScope3",
      ]);
      const needsRecompute = Object.keys(updates).some((k) => RECOMPUTE_FIELDS.has(k));

      if (needsRecompute) {
        const tempAction = {
          capitalInvestment: Number(merged.capitalInvestment) || 0,
          expectedEnergySavingsKwh: Number(merged.expectedEnergySavingsKwh) || 0,
          currentUtilityRate: Number(merged.currentUtilityRate) || 0.25,
          expectedEmissionReductionPct: Number(merged.expectedEmissionReductionPct) || 0,
          type: merged.type || "OTHER",
          targetYear: Number(merged.targetYear) || 2030,
        };
        const { netSavings, paybackPeriod } = computeActionROI(tempAction as any);
        const { netGhgAbatement } = computeActionImpact(
          tempAction as any,
          Number(updates.baselineScope1) || 0,
          Number(updates.baselineScope2) || 0,
          Number(updates.baselineScope3) || 0
        );

        const fyMatch = (merged.financialYear || "FY2026").match(/FY(\d{4})/);
        const baselineYear = fyMatch ? parseInt(fyMatch[1]) : new Date().getFullYear();
        const usefulLife = Math.max(tempAction.targetYear - baselineYear, 1);
        const annualizedCapEx = tempAction.capitalInvestment / usefulLife;
        const marginalAbatementCost =
          netGhgAbatement > 0 ? (annualizedCapEx - netSavings) / netGhgAbatement : 0;

        updates.netSavings = netSavings;
        updates.paybackPeriod = isFinite(paybackPeriod) ? paybackPeriod : null;
        updates.netGhgAbatement = netGhgAbatement;
        updates.marginalAbatementCost = marginalAbatementCost;
      }

      updates.updatedAt = new Date();

      await db.collection("ghg_transition_actions").updateOne(
        { _id: new ObjectId(id) },
        { $set: updates }
      );
      return NextResponse.json({ success: true });
    }

    if (body._action === "create") {
      const company = body.company || "";
      const action = {
        company,
        userEmail: body.userEmail || "",
        financialYear: body.financialYear || "FY2026",
        name: body.name || "",
        type: body.type || "OTHER",
        status: body.status || "PLANNED",
        location: body.location || "",
        assignedOwner: body.assignedOwner || "",
        targetYear: body.targetYear || 2030,
        description: body.description || "",
        capitalInvestment: Number(body.capitalInvestment) || 0,
        expectedEnergySavingsKwh: Number(body.expectedEnergySavingsKwh) || 0,
        currentUtilityRate: Number(body.currentUtilityRate) || 0.25,
        expectedEmissionReductionPct: Number(body.expectedEmissionReductionPct) || 0,
        netSavings: 0,
        paybackPeriod: null,
        netGhgAbatement: 0,
        marginalAbatementCost: 0,
        isActive: body.isActive !== false,
        highUncertainty: false,
        opportunityId: body.opportunityId || "",
        solutionSource: body.solutionSource || "",
        solutionName: body.solutionName || "",
        solutionSector: body.solutionSector || "",
        solutionCluster: body.solutionCluster || "",
        solutionAdoptionUnit: body.solutionAdoptionUnit || "",
        solutionEffectivenessTCO2ePerUnit: body.solutionEffectivenessTCO2ePerUnit != null ? Number(body.solutionEffectivenessTCO2ePerUnit) : null,
        solutionClassification: body.solutionClassification || "",
        adoptionUnits: Number(body.adoptionUnits) || 0,
        annualReductionTCO2e: Number(body.annualReductionTCO2e) || 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const { netSavings, paybackPeriod } = computeActionROI(action);
      const { netGhgAbatement } = computeActionImpact(
        action,
        Number(body.baselineScope1) || 0,
        Number(body.baselineScope2) || 0,
        Number(body.baselineScope3) || 0
      );

      action.netSavings = netSavings;
      (action as any).paybackPeriod = isFinite(paybackPeriod) ? paybackPeriod : null;
      action.netGhgAbatement = netGhgAbatement;

      const fyMatch = (action.financialYear || "FY2026").match(/FY(\d{4})/);
      const baselineYear = fyMatch ? parseInt(fyMatch[1]) : new Date().getFullYear();
      const usefulLife = Math.max(action.targetYear - baselineYear, 1);
      const annualizedCapEx = action.capitalInvestment / usefulLife;
      action.marginalAbatementCost =
        netGhgAbatement > 0 ? (annualizedCapEx - netSavings) / netGhgAbatement : 0;

      const insertResult = await db.collection("ghg_transition_actions").insertOne(action);
      return NextResponse.json({ success: true, insertedId: insertResult.insertedId, action });
    }

    return NextResponse.json({ success: false, message: "Unknown action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to process transition planning request" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || "";
    const financialYear = searchParams.get("financialYear") || "FY2026";

    await client.connect();
    const db = client.db("tilnest");

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;

    const actions = await db
      .collection("ghg_transition_actions")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    // Fetch stored external trend configs
    const trendDoc = await db
      .collection("ghg_external_trends")
      .findOne({ company, financialYear });

    const oldDefaultSnippets = [
      "reaches 84% renewables",
      "reaches 80% renewables",
      "ban on ICE vehicle",
      "adopt SBTi targets",
    ];
    const rawTrends: ExternalTrendConfig[] = trendDoc?.trends || DEFAULT_TRENDS;
    const externalTrends: ExternalTrendConfig[] = DEFAULT_TRENDS.map((def) => {
      const stored = rawTrends.find((t) => t.type === def.type);
      const rawNote = typeof stored?.customNote === "string" ? stored.customNote.trim() : "";
      const isOldDefault = rawNote.length > 0 && oldDefaultSnippets.some((s) => rawNote.includes(s));
      return {
        type: def.type,
        enabled: stored ? Boolean(stored.enabled) : def.enabled,
        intensity: stored && typeof stored.intensity === "number" ? stored.intensity : def.intensity,
        customNote: isOldDefault ? "" : rawNote,
      };
    });

    const baseline = await fetchBaseline(company, financialYear);
    const historical = await fetchHistorical(company, financialYear);

    const fyMatch = financialYear.match(/FY(\d{4})/);
    const currentYear = fyMatch ? parseInt(fyMatch[1]) : new Date().getFullYear();

    const projection = computeProjection({
      baselineYear: currentYear,
      baselineScope1: baseline.scope1,
      baselineScope2: baseline.scope2,
      baselineScope3: baseline.scope3,
      annualGrowthRate: 0.03,
      targetYears: [2030, 2040, 2050],
      externalTrends,
      actions: actions.map((a: any) => ({ ...a, id: a._id?.toString() })),
      historical,
    });

    return NextResponse.json({
      success: true,
      actions,
      baseline,
      historical,
      externalTrends,
      projection: projection.projection,
      macCurve: projection.macCurve,
      warmingScenarios: projection.warmingScenarios,
      summary: {
        totalAbatement: projection.totalAbatement,
        totalSavings: projection.totalSavings,
        averagePayback: projection.averagePayback,
        actionCount: actions.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch transition planning data" },
      { status: 500 }
    );
  }
}
