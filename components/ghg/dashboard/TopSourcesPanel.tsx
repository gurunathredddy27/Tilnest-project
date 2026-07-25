export default function TopSourcesPanel({
  sources,
  total,
}: {
  sources: any[];
  total: number;
}) {
  if (sources.length === 0) {
    return (
      <div className="h-[35px] flex items-center justify-center text-xs text-slate-500 mt-4">
        No emission entries yet. Start by adding data in Scope 1, 2 or 3.
      </div>
    );
  }

  return (
    <div className="mt-4">
      <div className="flex h-3 rounded-full overflow-hidden bg-slate-100 mb-4">
        {sources.map((source) => (
          <div
            key={source.category}
            className="h-full bg-[#009879]"
            style={{
              width: `${source.percentage}%`,
              opacity: 0.35 + source.percentage / 100,
            }}
            title={`${source.category}: ${source.percentage}%`}
          />
        ))}
      </div>

      <div className="space-y-2">
        {sources.map((source, index) => (
          <div
            key={source.category}
            className="flex items-center justify-between text-xs border-b last:border-b-0 pb-2"
          >
            <div>
              <span className="font-semibold text-[#0f2f4a]">
                {index + 1}. {source.category}
              </span>

              <p className="text-slate-400">
                {source.scope} · {source.percentage}% of total
              </p>
            </div>

            <span className="font-semibold text-[#009879]">
              {source.emissions.toFixed(2)} tCO₂e
            </span>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-slate-400 mt-3">
        Total footprint: {total.toFixed(2)} tCO₂e
      </p>
    </div>
  );
}