"use client";

import { useState, useEffect, useCallback } from "react";
import { ExternalLink, Layers, Search } from "lucide-react";
import { ReportingFramework, SECTORS, PeerBenchmark } from "@/lib/ghg/reporting";

type PeerBenchmarkTabProps = {
  framework: ReportingFramework;
  sectionId: string;
  onInsertInspiration: (content: string) => void;
};

export default function PeerBenchmarkTab({
  framework,
  sectionId,
  onInsertInspiration,
}: PeerBenchmarkTabProps) {
  const [sector, setSector] = useState("");
  const [year, setYear] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [benchmarks, setBenchmarks] = useState<PeerBenchmark[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchBenchmarks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        framework,
        sectionId,
      });
      if (sector) params.set("sector", sector);
      if (year) params.set("year", year);
      if (companyFilter) params.set("company", companyFilter);
      const res = await fetch(`/api/ghg/reporting/benchmarks?${params}`);
      if (res.ok) {
        const data = await res.json();
        setBenchmarks(data.records ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [framework, sectionId, sector, year, companyFilter]);

  useEffect(() => {
    fetchBenchmarks();
  }, [fetchBenchmarks]);

  return (
    <div className="p-4 space-y-4">
      <div className="space-y-2">
        <input
          type="text"
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          placeholder="Search by company name..."
          className="w-full text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white text-gray-700
            focus:outline-none focus:ring-2 focus:ring-[#009879]/20 focus:border-[#009879]"
        />
        <div className="flex items-center gap-2">
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="flex-1 text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white text-gray-700
              focus:outline-none focus:ring-2 focus:ring-[#009879]/20 focus:border-[#009879]"
          >
            <option value="">All Sectors</option>
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="Year"
            className="w-20 text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white text-gray-700
              focus:outline-none focus:ring-2 focus:ring-[#009879]/20 focus:border-[#009879]"
          />
        </div>
      </div>

      {loading && (
        <div className="text-center py-8">
          <div className="inline-block w-5 h-5 border-2 border-[#009879] border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!loading && benchmarks.length === 0 && (
        <div className="flex flex-col items-center py-8 text-gray-400">
          <Search className="w-6 h-6 mb-2" />
          <span className="text-xs">No benchmarks found</span>
        </div>
      )}

      <div className="space-y-3">
        {benchmarks.map((b) => (
          <div
            key={b._id}
            className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-2"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-gray-800">
                {b.companyName}
              </h4>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-200 text-gray-600">
                {b.year}
              </span>
            </div>
            <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">
              {b.sector}
            </p>
            <p className="text-xs text-gray-600 leading-relaxed line-clamp-4">
              {b.content}
            </p>
            <div className="flex items-center justify-between pt-1">
              {b.sourceUrl && b.sourceUrl !== "#" && (
                <a
                  href={b.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[10px] text-blue-500 hover:text-blue-700 transition-colors"
                >
                  <ExternalLink className="w-3 h-3" />
                  View Original Report
                </a>
              )}
              <button
                onClick={() => onInsertInspiration(b.content)}
                className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold text-[#009879]
                  border border-[#009879] rounded-lg hover:bg-[#009879]/5 transition-colors ml-auto"
              >
                <Layers className="w-3 h-3" />
                Use Structure
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
