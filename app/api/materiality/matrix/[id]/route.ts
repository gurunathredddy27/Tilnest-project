import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_req: Request, { params }: Params) {
  try {
    const { id } = await params;
    let objectId: ObjectId;
    try {
      objectId = new ObjectId(id);
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid assessment ID" },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("tilnest");

    const assessment = await db
      .collection("materiality_assessments")
      .findOne({ _id: objectId });

    if (!assessment) {
      return NextResponse.json(
        { success: false, message: "Assessment not found" },
        { status: 404 }
      );
    }

    const scoringEntries: any[] = assessment.scoringEntries || [];
    const iroEntries: any[] = assessment.iroEntries || [];
    const thresholdConfig = assessment.thresholdConfig || {};
    const impactThreshold = thresholdConfig.impactThreshold ?? 8;
    const financialThreshold = thresholdConfig.financialThreshold ?? 8;

    const matrixPoints = scoringEntries
      .filter(
        (e: any) =>
          e.finalImpactScore != null && e.finalFinancialScore != null
      )
      .map((e: any) => {
        const impactScore = e.finalImpactScore as number;
        const financialScore = e.finalFinancialScore as number;
        const composite = +((impactScore + financialScore) / 2).toFixed(1);

        const esrsEntry = iroEntries.find(
          (i: any) => i.topicId === e.topicId
        );

        const isDisclosure =
          impactScore >= impactThreshold &&
          financialScore >= financialThreshold;

        return {
          topicId: e.topicId,
          topicLabel: e.topicLabel,
          segment: e.topicSegment,
          iroType: e.iroType,
          iroStatus: e.iroStatus,
          impactScore,
          financialScore,
          composite,
          materialityCategory: e.materialityCategory ?? null,
          actionCategory: isDisclosure
            ? "DISCLOSURE_REQUIRED"
            : "INTERNAL_MONITORING",
          esrsReferences: esrsEntry?.esrsReferences ?? [],
        };
      });

    const thresholds = {
      impactThreshold,
      financialThreshold,
      impactJustification: thresholdConfig.impactJustification ?? null,
      financialJustification: thresholdConfig.financialJustification ?? null,
    };

    const summary = {
      totalTopics: matrixPoints.length,
      disclosureRequired: matrixPoints.filter(
        (p: any) => p.actionCategory === "DISCLOSURE_REQUIRED"
      ).length,
      internalMonitoring: matrixPoints.filter(
        (p: any) => p.actionCategory === "INTERNAL_MONITORING"
      ).length,
    };

    return NextResponse.json({
      success: true,
      assessmentId: id,
      company: assessment.company,
      financialYear: assessment.financialYear,
      standard: assessment.standard,
      approach: assessment.approach,
      thresholds,
      matrixPoints,
      summary,
      exportedAt: new Date().toISOString(),
      version: "1.0",
    });
  } catch (error) {
    console.error("Matrix export failed:", error);
    return NextResponse.json(
      { success: false, message: "Failed to export matrix data" },
      { status: 500 }
    );
  }
}
