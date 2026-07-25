"use client";

import ScopeCard from "@/components/ghg/dashboard/ScopeCard";
import BreakdownRow from "@/components/ghg/dashboard/BreakdownRow";
import StackedMonthlyChart from "@/components/ghg/dashboard/StackedMonthlyChart";
import TopSourcesPanel from "@/components/ghg/dashboard/TopSourcesPanel";
import CategoryTable from "@/components/ghg/dashboard/CategoryTable";


import { BarChart3, Database, Flame, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { useCompany } from "@/context/CompanyContext";

import TrendFilterRibbon from "@/components/ghg/dashboard/TrendFilterRibbon";
import MultiYearTrendChart from "@/components/ghg/dashboard/MultiYearTrendChart";
import TrendDataMatrix from "@/components/ghg/dashboard/TrendDataMatrix";

export default function GHGReportsDashboard() {
  const { company, financialYear, setFinancialYear } = useCompany();


  const [summary, setSummary] = useState({
    total: 0,
    scope1: 0,
    scope2: 0,
    scope3: 0,
    
    totalOffsets: 0,
    offsetPercentage: 0,
    dataCoverage: 0,

    topSources: [] as any[],
    monthlyEmissions: [] as any[],
    categoryTable: [] as any[],
    trendData: [] as any[],
  });
  const [chartView, setChartView] = useState<"monthly" | "yearly">("monthly");
    const [activeTab, setActiveTab] = useState<
        "summary" | "trends" | "inventory" | "scope3"
    >("summary");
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
        
        <div className="flex items-center justify-between mb-6">
            <div>
                <h1 className="text-[22px] font-bold">Emissions Reports</h1>
            </div>

            <button
                onClick={() => window.print()}
                className="bg-[#009879] text-white text-xs px-4 py-2 rounded-lg hover:bg-[#007a5f]"
            >
                Download Report
            </button>
            </div>
 
        <div className="flex items-center justify-between mb-5">
          <div className="flex gap-2 bg-white border rounded-xl p-2 w-fit">
            {[
            { key: "summary", label: "Emission summary" },
            { key: "trends", label: "Trends" },
            { key: "inventory", label: "Inventory report" },
            { key: "scope3", label: "Scope 3" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() =>
                setActiveTab(tab.key as "summary" | "trends" | "inventory" | "scope3")
                }
                className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                  activeTab === tab.key
                    ? "bg-[#009879] text-white"
                    : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

        </div>
      {activeTab === "summary" && (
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

            <div className="h-[170px] flex flex-col items-center justify-center text-center">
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
                <div className="space-y-2 w-full">
                  <BreakdownRow
                    label="Scope 1"
                    value={summary.scope1}
                    total={summary.total}
                  />
                  <BreakdownRow
                    label="Scope 2"
                    value={summary.scope2}
                    total={summary.total}
                  />
                  <BreakdownRow
                    label="Scope 3"
                    value={summary.scope3}
                    total={summary.total}
                  />
                </div>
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

          </div>

          <TopSourcesPanel
            sources={summary.topSources}
            total={summary.total}
          />
        </section>
        </>
         )}
        {activeTab === "trends" && (
  <>
        <TrendFilterRibbon
          location={trendLocation}
          setLocation={setTrendLocation}
          category={trendCategory}
          setCategory={setTrendCategory}
          selectedYears={selectedTrendYears}
          setSelectedYears={setSelectedTrendYears}
          calendarMode={trendCalendarMode}
          setCalendarMode={setTrendCalendarMode}
          availableYears={summary.trendData.map((item: any) => item.year)}
        />
        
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
          </>
)}

        {activeTab === "inventory" && (
          <CategoryTable data={summary.categoryTable} />
        )}

        {activeTab === "scope3" && (
                <section className="bg-white rounded-xl border p-5">
                    <h3 className="font-semibold text-sm mb-1">Scope 3</h3>
                    <p className="text-xs text-slate-500 mb-4">
                    Scope 3 supplier and value-chain emissions summary
                    </p>

                    <CategoryTable
                    data={summary.categoryTable.filter((item: any) => item.category === "Scope 3")}
                    />
                </section>
                )}
      </div>
    </main>
  );
}
