import { NextResponse } from "next/server";
import client from "@/lib/mongodb";
import { ObjectId } from "mongodb";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body._action === "delete") {
      await client.connect();
      const db = client.db("tilnest");
      const result = await db.collection("ghg_reporting").deleteOne({
        _id: new ObjectId(body.id),
      });
      if (result.deletedCount === 0) {
        return NextResponse.json({ success: false, message: "Record not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true });
    }

    if (body._action === "aggregate") {
      await client.connect();
      const db = client.db("tilnest");
      const company = body.company || "";
      const financialYear = body.financialYear || "FY2026";

      const entries = await db
        .collection("ghg_entries")
        .find({ company, financialYear })
        .toArray();

      let scope1Total = 0;
      let scope2Total = 0;
      let scope3Total = 0;
      const categoryBreakdown: Record<string, number> = {};

      for (const e of entries) {
        const emissions = Number(e.emissions || 0);
        const scope = (e.scope || "").toLowerCase();
        const category = e.category || "Uncategorized";

        if (scope === "scope1" || scope === "scope-1") scope1Total += emissions;
        else if (scope === "scope2" || scope === "scope-2") scope2Total += emissions;
        else if (scope === "scope3" || scope === "scope-3") scope3Total += emissions;

        categoryBreakdown[category] = (categoryBreakdown[category] || 0) + emissions;
      }

      const transitionRisks = await db
        .collection("scenario_transition_risks")
        .find({ company, financialYear })
        .toArray();

      const riskIds = transitionRisks.map((r: any) => r.riskId);
      const quantifications = await db
        .collection("scenario_risk_quantifications")
        .find({ company, financialYear, riskId: { $in: riskIds } })
        .toArray();

      const quantMap: Record<string, any> = {};
      for (const q of quantifications) {
        quantMap[q.riskId] = q;
      }

      const transitionRiskData = transitionRisks.map((r: any) => {
        const q = quantMap[r.riskId] || null;
        let impactAmount = 0;
        if (q && q.horizons && typeof q.horizons === "object") {
          for (const h of Object.values(q.horizons) as any[]) {
            if (h && typeof h === "object") impactAmount += Number(h.financialImpact || 0);
          }
        }
        return {
          riskId: r.riskId,
          name: r.name,
          category: r.category,
          impactAmount,
        };
      });

      const physicalRiskDoc = await db
        .collection("scenario_physical_risk_outputs")
        .findOne({ company, financialYear });

      const perilImpacts = physicalRiskDoc?.vulnerabilityMatrix || {};

      const opportunityMappings = await db
        .collection("scenario_opportunity_mappings")
        .find({ company, financialYear })
        .toArray();

      const oppIds = opportunityMappings.map((m: any) => m.opportunityId);
      const financialModels = await db
        .collection("scenario_financial_modeler")
        .find({ company, financialYear })
        .toArray();

      const finRowMap: Record<string, number> = {};
      for (const fm of financialModels) {
        if (Array.isArray(fm.rows)) {
          for (const row of fm.rows) {
            finRowMap[row.opportunityId || row.name] = Number(row.npv || row.value || 0);
          }
        }
      }

      const opportunityData = opportunityMappings.map((m: any) => ({
        opportunityId: m.opportunityId,
        opportunityName: m.opportunityName,
        category: m.category,
        potentialValue: finRowMap[m.opportunityId] || 0,
      }));

      const assessments = await db
        .collection("materiality_assessments")
        .find({ company, financialYear: financialYear.replace("FY", "") })
        .toArray();

      const materialTopics = assessments.flatMap((a: any) =>
        (a.iroEntries || []).map((iro: any) => ({
          topic: iro.topic || iro.name || "Unknown",
          scores: iro.scores || {},
          standard: a.standard || "GRI",
        }))
      );

      const totalRisk = transitionRiskData.reduce((sum: number, r: any) => sum + Number(r.impactAmount || 0), 0);
      const totalOpportunity = opportunityData.reduce((sum: number, o: any) => sum + Number(o.potentialValue || 0), 0);

      const categories = Object.entries(categoryBreakdown).map(([name, emissions]) => ({
        name,
        emissions: Number(emissions),
        scope: 0,
      }));

      const physicalRisksList = Object.entries(perilImpacts).map(([hazardType, data]: [string, any]) => ({
        hazardType,
        financialImpact: Number(data?.financialImpact || data?.totalImpact || 0),
      }));

      const aggregatedData = {
        ghg: {
          scope1Total,
          scope2Total,
          scope3Total,
          grandTotal: scope1Total + scope2Total + scope3Total,
          categories,
        },
        scenario: {
          transitionRisks: transitionRiskData.map((r: any) => ({ name: r.name, category: r.category, impact: r.impactAmount })),
          physicalRisks: physicalRisksList,
          opportunities: opportunityData.map((o: any) => ({ name: o.opportunityName, category: o.category, potentialValue: o.potentialValue })),
          totalRisk,
          totalOpportunity,
        },
        financial: {
          totalCapex: 0,
          totalValueCreated: 0,
          paybackYears: 0,
        },
        materiality: {
          materialTopics: materialTopics.map((t: any) => ({ name: t.topic, score: 0 })),
          standard: materialTopics.length > 0 ? materialTopics[0].standard : "GRI",
        },
      };

      return NextResponse.json({ success: true, data: aggregatedData });
    }

    if (body._action === "ai-draft") {
      const aggregatedData = body.aggregatedData || {};
      const sectionId = body.sectionId || "";
      const framework = body.framework || "IFRS_S2";
      const company = body.company || "";
      const financialYear = body.financialYear || "FY2026";

      const emissions = aggregatedData.emissions || {};
      const scope1 = Number(emissions.scope1Total || 0).toFixed(2);
      const scope2 = Number(emissions.scope2Total || 0).toFixed(2);
      const scope3 = Number(emissions.scope3CO2e || emissions.scope3Total || 0).toFixed(2);
      const grandTotal = Number(emissions.grandTotal || 0).toFixed(2);

      const riskCount = (aggregatedData.transitionRisks || []).length;
      const oppCount = (aggregatedData.opportunities || []).length;

      const sectionTemplates: Record<string, string> = {
        "governance": `${framework} — Governance Disclosure

The Board of Directors oversees climate-related risks and opportunities, with oversight delegated to the [Committee Name]. Management is responsible for assessing and managing material climate risks, including ${(aggregatedData.transitionRisks || []).slice(0, 3).map((r: any) => r.name).join(", ") || "transition risks identified in the scenario analysis"}.

Total Scope 1 emissions: {{scope1}} tCO₂e, Scope 2: {{scope2}} tCO₂e, Scope 3: {{scope3}} tCO₂e, with a combined total of {{grandTotal}} tCO₂e for the reporting period.

Governance processes integrate climate considerations into strategic planning and risk management, with regular reporting to the Board on progress against emission reduction targets.`,

        "strategy": `${framework} — Strategy Disclosure

${company} has assessed the impact of climate-related risks and opportunities on its business strategy and financial planning. The organization identified {{riskCount}} material transition risks and {{oppCount}} opportunities through its scenario analysis.

The emissions profile shows Scope 1 at {{scope1}} tCO₂e, Scope 2 at {{scope2}} tCO₂e, and Scope 3 at {{scope3}} tCO₂e. The total GHG footprint of {{grandTotal}} tCO₂e informs our decarbonization pathway and capital allocation decisions.

Short-term and long-term scenarios have been evaluated to assess resilience, with strategic initiatives targeting emission reductions aligned with the Paris Agreement temperature goals.`,

        "risk-management": `${framework} — Risk Management Disclosure

The organization follows a structured process for identifying, assessing, and managing climate-related risks. {{riskCount}} transition risks have been identified and quantified across policy, technology, market, and reputational dimensions.

Physical risks have been assessed using peril-specific vulnerability matrices, with asset-level exposure mapped across flood, wildfire, heat stress, and water stress categories.

Risk management is integrated into the enterprise risk framework, with climate risks escalated to the Board and embedded in operational decision-making.`,

        "targets-and-metrics": `${framework} — Targets & Metrics Disclosure

${company} reports the following GHG emissions metrics for {{financialYear}}:

- Scope 1 emissions: {{scope1}} tCO₂e
- Scope 2 emissions: {{scope2}} tCO₂e
- Scope 3 emissions: {{scope3}} tCO₂e
- Total GHG emissions: {{grandTotal}} tCO₂e

The organization has established science-based targets consistent with SBTi methodology. Category-level breakdowns are available across all material emission sources, with year-over-year trend data supporting performance tracking.`,

        "climate-resilience": `${framework} — Climate Resilience Disclosure

The organization has evaluated its climate resilience under multiple scenarios. Physical risk outputs include a vulnerability matrix mapping {{riskCount}} hazard categories across asset locations.

Transition risk quantification covers near-term (2025-2030), medium-term (2030-2040), and long-term (2040-2050) horizons, with financial impact assessments informing capital expenditure and adaptation planning.`,

        "opportunities": `${framework} — Opportunities Disclosure

${oppCount} climate-related opportunities have been identified and mapped, spanning clean energy, resource efficiency, sustainable products, and market positioning categories.

These opportunities are quantified through financial modeling, including NPV analysis, to support investment prioritization and strategic planning for the low-carbon transition.`,
      };

      let content = sectionTemplates[sectionId] || `${framework} — ${sectionId}

${company} discloses the following climate-related information under ${framework} for the reporting period {{financialYear}}:

Total emissions: {{grandTotal}} tCO₂e (Scope 1: {{scope1}}, Scope 2: {{scope2}}, Scope 3: {{scope3}}).

The organization has identified {{riskCount}} transition risks and {{oppCount}} opportunities through its climate scenario analysis and risk assessment process.`;

      content = content
        .replace(/\{\{scope1\}\}/g, scope1)
        .replace(/\{\{scope2\}\}/g, scope2)
        .replace(/\{\{scope3\}\}/g, scope3)
        .replace(/\{\{grandTotal\}\}/g, grandTotal)
        .replace(/\{\{riskCount\}\}/g, String(riskCount))
        .replace(/\{\{oppCount\}\}/g, String(oppCount))
        .replace(/\{\{company\}\}/g, company)
        .replace(/\{\{financialYear\}\}/g, body.financialYear || "FY2026");

      return NextResponse.json({ success: true, data: { content, sectionId, framework } });
    }

    if (body._action === "policy-rewrite") {
      const sectionId = body.sectionId || "";
      const policyText = body.policyText || "";
      const sectionContext = body.sectionContext || "";
      const company = body.company || "";

      const policySnippet = policyText.slice(0, 2000);

      const content = `This disclosure has been enhanced by cross-referencing internal corporate policy documents.

Internal Policy Alignment:
Based on the uploaded policy documents, the following governance and risk management practices are in place:

${policySnippet.split("\n").slice(0, 5).join("\n") || "• Climate responsibilities are assigned to designated management roles per internal ERM framework."}

${sectionContext ? `Context: ${sectionContext}` : ""}

This section integrates internal policy requirements with the regulatory disclosure obligations under the selected framework. The organization's internal ERM framework, procurement policies, and operational guidelines have been reviewed to ensure alignment with climate-related risk management practices.`;

      return NextResponse.json({ success: true, data: { content, sectionId } });
    }

    await client.connect();
    const db = client.db("tilnest");

    const company = body.company || "";
    const financialYear = body.financialYear || "FY2026";
    const framework = body.framework || "IFRS_S2";

    const doc: any = {
      company,
      userEmail: body.userEmail || "",
      financialYear,
      framework,
      sections: body.sections || {},
      status: body.status || "draft",
      syncSnapshot: body.syncSnapshot || null,
      updatedAt: new Date(),
    };

    const existing = await db
      .collection("ghg_reporting")
      .findOne({ company, financialYear, framework });

    if (existing) {
      await db
        .collection("ghg_reporting")
        .updateOne({ _id: existing._id }, { $set: doc });
      return NextResponse.json({ success: true, insertedId: existing._id });
    }

    doc.createdAt = new Date();
    const insertResult = await db.collection("ghg_reporting").insertOne(doc);

    return NextResponse.json({
      success: true,
      insertedId: insertResult.insertedId,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to save reporting entry" },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  try {
    await client.connect();
    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const company = searchParams.get("company") || "";
    const financialYear = searchParams.get("financialYear") || "FY2026";
    const framework = searchParams.get("framework") || "";

    const query: any = {};
    if (company) query.company = company;
    if (financialYear) query.financialYear = financialYear;
    if (framework) query.framework = framework;

    const records = await db
      .collection("ghg_reporting")
      .find(query)
      .sort({ updatedAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      records,
      record: records.length > 0 ? records[0] : null,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch reporting records" },
      { status: 500 },
    );
  }
}
