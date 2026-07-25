"use client";

import MetricBadge from "@/components/ghg/dashboard/MetricBadge";
import ScopeCard from "@/components/ghg/dashboard/ScopeCard";
import DonutChart from "@/components/ghg/dashboard/DonutChart";
import StackedMonthlyChart from "@/components/ghg/dashboard/StackedMonthlyChart";
import TopSourcesPanel from "@/components/ghg/dashboard/TopSourcesPanel";
import CategoryTable from "@/components/ghg/dashboard/CategoryTable";
import { useRouter } from "next/navigation";

import { BarChart3, Database, Flame, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { useCompany } from "@/context/CompanyContext";

import TrendFilterRibbon from "@/components/ghg/dashboard/TrendFilterRibbon";
import MultiYearTrendChart from "@/components/ghg/dashboard/MultiYearTrendChart";
import TrendDataMatrix from "@/components/ghg/dashboard/TrendDataMatrix";

export default function GHGDashboard() {
  const { company, financialYear, setFinancialYear } = useCompany();
  const router = useRouter();

  const [summary, setSummary] = useState({
    total: 0,
    scope1: 0,
    scope2: 0,
    scope3: 0,
    
    totalOffsets: 0,
    offsetPercentage: 0,
    dataCoverage: 0,
    emissionIntensity: 0,

    topSources: [] as any[],
    monthlyEmissions: [] as any[],
    categoryTable: [] as any[],
    trendData: [] as any[],
  });
  const [chartView, setChartView] = useState<"monthly" | "yearly">("monthly");
  // const [activeTab, setActiveTab] = useState<"summary" | "trends" | "inventory">("summary");
  const [trendLocation, setTrendLocation] = useState("All Locations");
  const [trendCategory, setTrendCategory] = useState("Electricity");
  const [selectedTrendYears, setSelectedTrendYears] = useState([
    "FY2026",
    "FY2025",
  ]);
  const [trendCalendarMode, setTrendCalendarMode] = useState<
    "financial" | "calendar"
  >("financial");
  const [showOffsets, setShowOffsets] = useState(false);
  const [visibleScopes, setVisibleScopes] = useState({
  scope1: true,
  scope2: true,
  scope3: true,
});

    useEffect(() => {
      const loadSummary = async () => {
        const userEmail = localStorage.getItem("userEmail") || "";

        const res = await fetch(
          `/api/ghg/entries?userEmail=${userEmail}&company=${encodeURIComponent(
            company
          )}&financialYear=${financialYear}`
        );

        const data = await res.json();

        if (data.success) {
          setSummary(data.summary);
        }
      };

    loadSummary();
  }, [company, financialYear]);

  const toggleScope = (scope: "scope1" | "scope2" | "scope3") => {
  setVisibleScopes((prev) => ({
    ...prev,
    [scope]: !prev[scope],
  }));
};

  return (
    <main className="min-h-screen bg-[#f7fafc] px-10 py-4 text-[#0f2f4a]">
      <div className="max-w-[1180px] mx-auto h-full">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-[22px] font-bold">Dashboard</h1>
            <p className="text-xs text-slate-500">
              GHG Emissions Inventory · {financialYear}
            </p>
          </div>

          <div className="flex gap-3 text-xs">
            {["FY2026", "FY2025", "FY2024", "FY2023"].map((year) => (
  <button
    key={year}
    onClick={() => setFinancialYear(year)}
    className={`px-3 py-1 rounded-full ${
      year === financialYear
        ? "bg-[#009879] text-white"
        : "text-slate-500 hover:bg-white"
    }`}
  >
    {year.replace("FY20", "FY")}
  </button>
))}
          </div>
        </div>

        <section className="bg-gradient-to-r from-[#006b4f] to-[#008f6b] rounded-xl p-4 text-white mb-3">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-xs font-semibold">
                Total Emissions · {financialYear}
              </p>

              <h2 className="text-4xl font-bold mt-1">
                {summary.total.toFixed(2)}
                <span className="text-base font-medium ml-1">tCO₂e</span>
              </h2>

              <p className="text-xs mt-2 text-green-100">
                Data updates from saved GHG entries
              </p>
            </div>

            <div className="flex gap-3">
              <MetricBadge
                value={summary.emissionIntensity > 0 ? summary.emissionIntensity.toFixed(2) : "—"}
                label="tCO₂e / employee"
                sub="Emission Intensity"
              />

              <MetricBadge
                value={`${summary.dataCoverage}%`}
                label="of inventory"
                sub="Data Coverage"
              />
            </div>
          </div>
        </section>
                <>

        <section className="grid grid-cols-3 gap-4 mb-5">
          <ScopeCard
            title="Scope 1"
            value={summary.scope1}
            icon={<Flame size={18} />}
            color="green"
            route="/dashboard/ghg/scope-1"
          />

          <ScopeCard
            title="Scope 2"
            value={summary.scope2}
            icon={<Zap size={18} />}
            color="orange"
            route="/dashboard/ghg/scope-2"
          />

          <ScopeCard
            title="Scope 3"
            value={summary.scope3}
            icon={<Database size={18} />}
            color="blue"
            route="/dashboard/ghg/scope-3"
          />
        </section>

        <section className="grid grid-cols-3 gap-4 mb-5">
          <div className="col-span-2 bg-white rounded-xl border p-5">
            <div className="flex justify-between mb-4">
              <div>
                <h3 className="font-semibold text-sm">Emissions by Month</h3>
                <p className="text-xs text-slate-500">
                  Monthly tCO₂e breakdown by scope
                </p>
              </div>

             <div className="flex gap-2 text-xs items-center">
                <button
                  onClick={() => setChartView("monthly")}
                  className={`px-3 py-1 rounded-full ${
                    chartView === "monthly"
                      ? "bg-[#009879] text-white"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  Monthly
                </button>

                <button
                  onClick={() => setChartView("yearly")}
                  className={`px-3 py-1 rounded-full ${
                    chartView === "yearly"
                      ? "bg-[#009879] text-white"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  Yearly
                </button>

                <button
                  onClick={() => setShowOffsets(!showOffsets)}
                  className={`px-3 py-1 rounded-full border ${
                    showOffsets
                      ? "border-[#009879] bg-green-50 text-[#007a5f]"
                      : "border-slate-200 text-slate-500 hover:border-[#009879]"
                  }`}
                >
                  Offsets
                </button>
               </div>
            </div>
            <div className="flex gap-2 mb-4 text-xs">
              {[
                { key: "scope1", label: "Scope 1" },
                { key: "scope2", label: "Scope 2" },
                { key: "scope3", label: "Scope 3" },
              ].map((scope) => (
                <button
                  key={scope.key}
                  onClick={() =>
                    toggleScope(scope.key as "scope1" | "scope2" | "scope3")
                  }
                  className={`px-3 py-1 rounded-full border ${
                    visibleScopes[scope.key as "scope1" | "scope2" | "scope3"]
                      ? "border-[#009879] bg-green-50 text-[#007a5f]"
                      : "border-slate-200 text-slate-400"
                  }`}
                >
                  {scope.label}
                </button>
              ))}
            </div>

            <StackedMonthlyChart
              data={summary.monthlyEmissions}
              view={chartView}
              showOffsets={showOffsets}
              visibleScopes={visibleScopes}
            />
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold text-sm">Scope Breakdown</h3>
            <p className="text-xs text-slate-500 mb-8">
              By GHG protocol scope
            </p>

            <div className="flex flex-col items-center justify-center text-center">
              {summary.total === 0 ? (
                <>
                  <div className="w-20 h-20 rounded-full border-[16px] border-slate-100 flex items-center justify-center">
                    <BarChart3 size={18} className="text-slate-400" />
                  </div>
                  <p className="text-xs text-slate-500 mt-4">
                    No emissions data yet
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Add entries across scopes
                  </p>
                </>
              ) : (
                <DonutChart
                  total={summary.total}
                  scope1={summary.scope1}
                  scope2={summary.scope2}
                  scope3={summary.scope3}
                />
              )}
            </div>
          </div>
          {showOffsets && (
            <div className="bg-white rounded-xl border p-5">
              <h3 className="font-semibold text-sm">Offsets</h3>
              <p className="text-xs text-slate-500 mb-6">
                Percentage of emissions offset
              </p>


              <div className="h-[170px] flex flex-col items-center justify-center text-center">
                <div
                  className="w-24 h-24 rounded-full flex items-center justify-center"
                  style={{
                    background: `conic-gradient(#009879 ${summary.offsetPercentage}%, #e5e7eb 0)`,
                  }}
                >
                  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                    <span className="text-sm font-bold text-[#0f2f4a]">
                      {summary.offsetPercentage}%
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-500 mt-4">
                  {summary.totalOffsets.toFixed(2)} tCO₂e offset
                </p>
              </div>
            </div>
          )}
        </section>

        <section className="bg-white rounded-xl border p-4 min-h-[95px]">
          <div className="flex justify-between">
            <div>
              <h3 className="font-semibold text-sm">Top Emissions Sources</h3>
              <p className="text-xs text-slate-500">Ranked by tCO₂e</p>
            </div>
         

            <button
              onClick={() => router.push("/dashboard/ghg/reports")}
              className="text-xs text-[#009879] hover:underline"
            >
              View all reports →
            </button>
          </div>

          <TopSourcesPanel
            sources={summary.topSources}
            total={summary.total}
          />
        </section>
        </>
         {/* )} */}
        
        <MultiYearTrendChart
          selectedYears={selectedTrendYears}
          calendarMode={trendCalendarMode}
          trendData={summary.trendData}
        />
        

        <TrendDataMatrix
          selectedYears={selectedTrendYears}
          calendarMode={trendCalendarMode}
          trendData={summary.trendData}
        />
        
      </div>
    </main>
  );
}
