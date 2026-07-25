"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCompany } from "@/context/CompanyContext";
import { Plus, LayoutDashboard } from "lucide-react";
import MaterialityWizard from "@/components/materiality/wizard/MaterialityWizard";
import type { Assessment } from "@/lib/materiality";

function MaterialityAssessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { company } = useCompany();
  const editId = searchParams.get("id") || null;

  const [existingRecord, setExistingRecord] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(!!editId);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    if (!editId || !company) return;
    let cancelled = false;
    (async () => {
      try {
        const params = new URLSearchParams({ company });
        const res = await fetch(`/api/materiality?${params}`);
        const data = await res.json();
        if (data.success && !cancelled) {
          const found = data.records.find((r: any) => r._id === editId);
          if (found) setExistingRecord(found as Assessment);
        }
      } catch (err) {
        console.error("Failed to load assessment", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [editId, company]);

  useEffect(() => {
    if (!company) return;
    (async () => {
      try {
        const params = new URLSearchParams({ company });
        const res = await fetch(`/api/materiality?${params}`);
        const data = await res.json();
        if (data.success) setSavedCount(data.records.length);
      } catch {}
    })();
  }, [company]);

  const onComplete = useCallback(() => {
    router.push("/dashboard/materiality");
  }, [router]);

  const onCancel = useCallback(() => {
    router.push("/dashboard/materiality");
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* ── Persistent Header ── */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between pl-[15%] pr-[15%]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#0B8F72] flex items-center justify-center">
              <svg className="w-4.5 h-4.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 17 3.5s1.5 2 2.5 3.5A10 10 0 0 1 11 20Z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 20v-7.5" />
              </svg>
            </div>
            <h1 className="text-base font-semibold text-[#0F2F4A]">
              Materiality Assessment
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/dashboard/client")}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <LayoutDashboard size={16} />
              Dashboard
            </button>
            <button
              onClick={() => router.push("/dashboard/materiality/assess")}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B8F72] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B8F72]/90 transition-colors"
            >
              <Plus size={16} />
              New Assessment
            </button>
          </div>
        </div>
      </header>

      {/* ── Content ── */}
      {loading ? (
        <div className="p-6 max-w-[960px] mx-auto">
          <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-500">
            Loading assessment...
          </div>
        </div>
      ) : (
        <div className="p-6 max-w-[960px] mx-auto">
          <MaterialityWizard
            existingRecord={existingRecord}
            onComplete={onComplete}
            onCancel={onCancel}
            savedAssessmentsCount={savedCount}
          />
        </div>
      )}
    </div>
  );
}

export default function MaterialityAssessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC]">
          <div className="p-6 max-w-[960px] mx-auto">
            <div className="bg-white rounded-xl border p-8 text-center text-sm text-gray-500">
              Loading...
            </div>
          </div>
        </div>
      }
    >
      <MaterialityAssessContent />
    </Suspense>
  );
}
