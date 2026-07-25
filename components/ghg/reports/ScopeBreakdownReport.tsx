export default function ScopeBreakdownReport({ summary }: { summary: any }) {
  const scopes = [
    { name: "Scope 1", value: summary.scope1 },
    { name: "Scope 2", value: summary.scope2 },
    { name: "Scope 3", value: summary.scope3 },
  ];

  const rankedScopes = [...scopes].sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-5 text-xs text-slate-700">
      <div>
        <h3 className="text-sm font-bold text-[#0f2f4a] mb-2">
          Scope Breakdown Report
        </h3>

        <p className="leading-6">
          This report shows how total emissions are distributed across Scope 1,
          Scope 2 and Scope 3 for the selected financial year.
        </p>
      </div>

      <div>
        <h4 className="font-semibold text-[#0f2f4a] mb-3">
          Scope Distribution
        </h4>

        <div className="space-y-3 bg-white border rounded-lg p-4">
          {scopes.map((scope) => {
            const percentage =
              summary.total > 0 ? (scope.value / summary.total) * 100 : 0;

            return (
              <div key={scope.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-[#0f2f4a]">
                    {scope.name}
                  </span>
                  <span>
                    {scope.value.toFixed(2)} tCO₂e · {percentage.toFixed(1)}%
                  </span>
                </div>

                <div className="w-full h-3 bg-slate-100 rounded-full">
                  <div
                    className="h-3 bg-[#009879] rounded-full"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>



      <div>
        <h4 className="font-semibold text-[#0f2f4a] mb-2">
          Ranked Scope Contribution
        </h4>

        <div className="border rounded-lg overflow-hidden bg-white">
          {rankedScopes.map((scope, index) => {
            const percentage =
              summary.total > 0 ? (scope.value / summary.total) * 100 : 0;

            return (
              <div
                key={scope.name}
                className="grid grid-cols-[60px_1fr_1fr] px-4 py-3 border-b last:border-b-0"
              >
                <span>#{index + 1}</span>
                <span className="font-semibold">{scope.name}</span>
                <span>
                  {scope.value.toFixed(2)} tCO₂e · {percentage.toFixed(0)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}