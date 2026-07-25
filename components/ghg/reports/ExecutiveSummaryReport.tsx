import MiniReportBox from "./MiniReportBox";

export default function ExecutiveSummaryReport({
  company,
  financialYear,
  summary,
}: {
  company: string;
  financialYear: string;
  summary: any;
}) {
  const highestScope = [
    { name: "Scope 1", value: summary.scope1 },
    { name: "Scope 2", value: summary.scope2 },
    { name: "Scope 3", value: summary.scope3 },
  ].sort((a, b) => b.value - a.value)[0];

  return (
    <div className="space-y-5 text-xs text-slate-700">
      <div>
        <h3 className="text-sm font-bold text-[#0f2f4a] mb-2">
          Executive Summary
        </h3>

        <p className="leading-6">
          {company} recorded total greenhouse gas emissions of{" "}
          <span className="font-semibold text-[#0f2f4a]">
            {summary.total.toFixed(2)} tCO₂e
          </span>{" "}
          for {financialYear}. The inventory covers Scope 1, Scope 2 and Scope
          3 emissions based on saved activity entries.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <MiniReportBox
          label="Scope 1"
          value={`${summary.scope1.toFixed(2)} tCO₂e`}
        />
        <MiniReportBox
          label="Scope 2"
          value={`${summary.scope2.toFixed(2)} tCO₂e`}
        />
        <MiniReportBox
          label="Scope 3"
          value={`${summary.scope3.toFixed(2)} tCO₂e`}
        />
      </div>

      <div>
        <h4 className="font-semibold text-[#0f2f4a] mb-2">Key Finding</h4>
        <p className="leading-6">
          The largest emissions contribution currently comes from{" "}
          <span className="font-semibold">{highestScope.name}</span>, with{" "}
          <span className="font-semibold">
            {highestScope.value.toFixed(2)} tCO₂e
          </span>
          . This area should be prioritized for deeper review, data validation
          and reduction planning.
        </p>
      </div>

      <div>
        <h4 className="font-semibold text-[#0f2f4a] mb-2">
          Top Emissions Sources
        </h4>

        {summary.topSources.length === 0 ? (
          <p className="text-slate-500">
            No top emissions sources available yet.
          </p>
        ) : (
          <div className="border rounded-lg overflow-hidden bg-white">
            {summary.topSources.slice(0, 3).map((source: any, index: number) => (
              <div
                key={source.category}
                className="grid grid-cols-[50px_1fr_1fr] px-4 py-3 border-b last:border-b-0"
              >
                <span>#{index + 1}</span>

                <span className="font-semibold text-[#0f2f4a]">
                  {source.category}
                </span>

                <span>
                  {source.emissions.toFixed(2)} tCO₂e · {source.percentage}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h4 className="font-semibold text-[#0f2f4a] mb-2">
          Monthly Emissions Trend
        </h4>

        {summary.monthlyEmissions.length === 0 ? (
          <p className="text-slate-500">
            No monthly emissions trend available yet.
          </p>
        ) : (
          <div className="border rounded-lg overflow-hidden bg-white">
            <div className="grid grid-cols-[1fr_1fr_1fr_1fr] bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500">
              <span>Month</span>
              <span>Scope 1</span>
              <span>Scope 2</span>
              <span>Scope 3</span>
            </div>

            {summary.monthlyEmissions.slice(0, 6).map((month: any) => (
              <div
                key={month.month}
                className="grid grid-cols-[1fr_1fr_1fr_1fr] px-4 py-2 border-t"
              >
                <span className="font-semibold text-[#0f2f4a]">
                  {month.month}
                </span>
                <span>{month.scope1.toFixed(2)}</span>
                <span>{month.scope2.toFixed(2)}</span>
                <span>{month.scope3.toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h4 className="font-semibold text-[#0f2f4a] mb-2">Data Coverage</h4>
        <p className="leading-6">
          Current inventory data coverage is{" "}
          <span className="font-semibold">{summary.dataCoverage}%</span>. Any
          missing activity data should be collected before final report
          publication.
        </p>
      </div>

      <div>
        <h4 className="font-semibold text-[#0f2f4a] mb-2">
          Inventory Quality Notes
        </h4>

        <div className="border rounded-lg bg-white p-4 space-y-2">
          <p>
            • The current report is generated from saved GHG activity entries for{" "}
            {financialYear}.
          </p>

          <p>
            • Data coverage is currently{" "}
            <span className="font-semibold">{summary.dataCoverage}%</span>. Any
            missing categories should be completed before final disclosure.
          </p>

          <p>
            • Scope totals should be reviewed against source documents, invoices,
            meter readings and supplier-provided data.
          </p>

          <p>
            • Final report values may change if additional activity records are
            added or existing records are updated.
          </p>
        </div>
      </div>

      <div>
        <h4 className="font-semibold text-[#0f2f4a] mb-2">
          Recommended Next Actions
        </h4>

        <ul className="list-disc pl-5 space-y-1">
          <li>Validate activity data and emission factors for major sources.</li>
          <li>Complete missing category data to improve inventory coverage.</li>
          <li>Review high-impact categories before final assurance.</li>
          <li>Prepare supporting evidence for audit-ready reporting.</li>
        </ul>
      </div>
    </div>
  );
}