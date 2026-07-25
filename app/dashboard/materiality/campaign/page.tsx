"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCompany } from "@/context/CompanyContext";
import CampaignManager from "@/components/materiality/campaign/CampaignManager";
import type { Assessment } from "@/lib/materiality";

function CampaignPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { company } = useCompany();
  const assessmentId = searchParams.get("id") || "";

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!assessmentId || !company) return;
    let cancelled = false;
    (async () => {
      try {
        const params = new URLSearchParams({ company });
        const res = await fetch(`/api/materiality?${params}`);
        const data = await res.json();
        if (data.success && !cancelled) {
          const found = data.records.find((r: any) => r._id === assessmentId);
          if (found) setAssessment(found as Assessment);
        }
      } catch (err) {
        console.error("Failed to load assessment", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [assessmentId, company]);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#F5F7FA]">
        <div className="bg-white rounded-xl border border-gray-200 px-8 py-6 text-sm text-gray-500 shadow-sm">
          Loading campaign data...
        </div>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#F5F7FA]">
        <div className="bg-white rounded-xl border border-gray-200 px-8 py-6 text-sm text-gray-500 shadow-sm">
          Assessment not found.
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-[#F5F7FA] overflow-hidden">
      <CampaignManager
        assessmentId={assessmentId}
        companyName={assessment.company}
        stakeholders={(assessment.stakeholders || [])
          .filter((s) => s.sendSurvey)
        }
        onBack={() => router.push(`/dashboard/materiality/assess?id=${assessmentId}`)}
      />
    </div>
  );
}

export default function CampaignPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen flex items-center justify-center bg-[#F5F7FA]">
          <div className="bg-white rounded-xl border border-gray-200 px-8 py-6 text-sm text-gray-500 shadow-sm">
            Loading...
          </div>
        </div>
      }
    >
      <CampaignPageContent />
    </Suspense>
  );
}
