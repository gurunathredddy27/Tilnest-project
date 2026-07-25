export default function CategoryDetailReport({ summary }: { summary: any }) {
  if (!summary.categoryTable || summary.categoryTable.length === 0) {
    return (
      <div className="text-xs text-slate-500">
        No category-level emissions data available yet.
      </div>
    );
  }

  return (
    <div className="space-y-5 text-xs text-slate-700">
      <div>
        <h3 className="text-sm font-bold text-[#0f2f4a] mb-2">
          Category Detail Report
        </h3>

        <p className="leading-6">
          This report provides category-level emissions detail across available
          GHG inventory records.
        </p>
      </div>

      <div className="border rounded-lg overflow-hidden bg-white">
        <div className="grid grid-cols-[2fr_1fr_1fr] bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500">
          <span>Category</span>
          <span>Emissions</span>
          <span>Share</span>
        </div>

        {summary.categoryTable.map((row: any) => (
          <div key={row.category}>
            <div className="grid grid-cols-[2fr_1fr_1fr] px-4 py-3 border-t">
              <span className="font-semibold text-[#0f2f4a]">
                {row.category}
              </span>

              <span>{row.emissions.toFixed(2)} tCO₂e</span>

              <span>{row.percentage}%</span>
            </div>

            {row.children?.map((child: any) => (
              <div
                key={child.category}
                className="grid grid-cols-[2fr_1fr_1fr] px-8 py-2 border-t bg-slate-50 text-slate-600"
              >
                <span>{child.category}</span>
                <span>{child.emissions.toFixed(2)} tCO₂e</span>
                <span>{child.percentage}%</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}