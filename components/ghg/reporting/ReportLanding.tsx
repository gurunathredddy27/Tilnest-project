"use client";

import { useEffect, useState } from "react";
import {
  FileText,
  Plus,
  Clock,
  Trash2,
} from "lucide-react";
import {
  ReportingFramework,
  ReportingDocument,
  FRAMEWORK_LABELS,
} from "@/lib/ghg/reporting";

const STATUS_BADGES: Record<string, string> = {
  draft: "bg-yellow-100 text-yellow-700",
  review: "bg-blue-100 text-blue-700",
  final: "bg-green-100 text-green-700",
};

type ReportLandingProps = {
  company: string;
  financialYear: string;
  onCreateNew: () => void;
  onSelectReport: (doc: ReportingDocument) => void;
};

export default function ReportLanding({
  company,
  financialYear,
  onCreateNew,
  onSelectReport,
}: ReportLandingProps) {
  const [reports, setReports] = useState<ReportingDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ company, financialYear });
      const res = await fetch(`/api/ghg/reporting?${params}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.records) {
          setReports(json.records);
        }
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (company && financialYear) fetchReports();
  }, [company, financialYear]);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      const res = await fetch("/api/ghg/reporting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ _action: "delete", id }),
      });
      if (res.ok) {
        setReports((prev) => prev.filter((r) => r._id !== id));
      }
    } finally {
      setDeleting(null);
    }
  };

  const completedReports = reports.filter(
    (r) => r.sections?.some((s) => s.status !== "empty" && s.content)
  );
  const draftReports = reports.filter(
    (r) => !r.sections?.some((s) => s.status !== "empty" && s.content)
  );

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-5 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Your Reports</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {reports.length} report{reports.length !== 1 ? "s" : ""} for{" "}
              {financialYear}
            </p>
          </div>
          <button
            onClick={onCreateNew}
            className="flex items-center gap-2 px-4 py-2 bg-[#009879] text-white text-sm font-semibold
              rounded-lg hover:bg-[#007a63] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create New Report
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-sm text-gray-500">Loading reports...</div>
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center">
            <FileText className="w-10 h-10 text-gray-300 mb-3" />
            <h3 className="text-sm font-semibold text-gray-700 mb-1">
              No reports yet
            </h3>
            <p className="text-xs text-gray-500 max-w-xs">
              Create your first sustainability report by selecting a reporting
              framework.
            </p>
            <button
              onClick={onCreateNew}
              className="mt-4 flex items-center gap-2 px-4 py-2 bg-[#009879] text-white text-sm font-semibold
                rounded-lg hover:bg-[#007a63] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create Report
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {completedReports.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Completed
                </h3>
                <div className="space-y-2">
                  {completedReports.map((r) => (
                    <ReportRow
                      key={r._id}
                      report={r}
                      onSelect={() => onSelectReport(r)}
                      onDelete={() => r._id && handleDelete(r._id)}
                      isDeleting={deleting === r._id}
                    />
                  ))}
                </div>
              </div>
            )}

            {draftReports.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Drafts
                </h3>
                <div className="space-y-2">
                  {draftReports.map((r) => (
                    <ReportRow
                      key={r._id}
                      report={r}
                      onSelect={() => onSelectReport(r)}
                      onDelete={() => r._id && handleDelete(r._id)}
                      isDeleting={deleting === r._id}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ReportRow({
  report,
  onSelect,
  onDelete,
  isDeleting,
}: {
  report: ReportingDocument;
  onSelect: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}) {
  const filledCount = report.sections?.filter(
    (s) => s.status !== "empty" && s.content
  ).length ?? 0;
  const totalCount = report.sections?.length ?? 0;
  const progress = totalCount > 0 ? Math.round((filledCount / totalCount) * 100) : 0;

  return (
    <div
      className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl
        hover:border-[#009879]/40 hover:shadow-sm transition-all group"
    >
      <button
        onClick={onSelect}
        className="flex items-center gap-4 flex-1 text-left"
      >
        <div className="w-10 h-10 rounded-lg bg-[#009879]/10 flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5 text-[#009879]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-gray-900 truncate">
              {FRAMEWORK_LABELS[report.framework] ?? report.framework}
            </h4>
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full uppercase ${
                STATUS_BADGES[report.status] ?? "bg-gray-100 text-gray-600"
              }`}
            >
              {report.status}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-xs text-gray-500">
              {filledCount}/{totalCount} sections
            </span>
            <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#009879] rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-xs text-gray-400">{progress}%</span>
          </div>
        </div>
      </button>

      <div className="flex items-center gap-3 ml-4">
        <div className="flex items-center gap-1 text-xs text-gray-400">
          <Clock className="w-3 h-3" />
          {report.updatedAt
            ? new Date(report.updatedAt).toLocaleDateString()
            : "—"}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          disabled={isDeleting}
          className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50
            opacity-0 group-hover:opacity-100 transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
