//Emissions Trend Visualization

export default function MultiYearTrendChart({
  selectedYears,
  calendarMode,
  trendData = [],
}: {
  selectedYears: string[];
  calendarMode: "financial" | "calendar";
  trendData?: any[];
}) {
  const months =
    calendarMode === "financial"
      ? ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun"]
      : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const activeYears = selectedYears.length > 0 ? selectedYears : ["FY2026"];
  const dataByYear: Record<string, number[]> = {};

  activeYears.forEach((year) => {
    const yearData = trendData.find((item) => item.year === year);

    dataByYear[year] = months.map((month) => {
      const monthData = yearData?.months?.find((m: any) => m.month === month);
      return monthData?.emissions || 0;
    });
  });

  const maxValue = Math.max(...Object.values(dataByYear).flat(), 1);
  const yearColors: Record<string, string> = {
  FY2026: "#0087a8",
  FY2025: "#ff9f43",
  FY2024: "#f7c948",
  FY2023: "#65b96f",
};
  return (
    <section className="bg-white rounded-xl border p-4 mt-5">
      <div className="mb-4">
        <h3 className="font-semibold text-sm">Emissions Trend Visualization</h3>
        <p className="text-xs text-slate-500">
          Multi-year monthly comparison based on selected filter values.
        </p>
      </div>

      <div className="h-[260px] border-l border-b border-slate-300 px-3 pt-4 relative">
        <div className="absolute left-2 top-2 bottom-8 flex flex-col justify-between text-[10px] text-slate-400">
          <span>{maxValue.toFixed(0)}</span>
          <span>{(maxValue / 2).toFixed(0)}</span>
          <span>0</span>
        </div>

        <div className="ml-8 h-full flex items-end justify-between gap-3">
          {months.map((month, monthIndex) => (
            <div key={month} className="flex-1 h-full flex flex-col justify-end">
              <div className="relative h-[210px]">
                {activeYears.map((year, yearIndex) => {
                  const value = dataByYear[year]?.[monthIndex] || 0;
                  const height = (value / maxValue) * 190;

                  return (
                    <div
                      key={year}
                      className="absolute bottom-0 w-1.5 rounded-t"
                        style={{
                          height: `${height}px`,
                          left: `${yearIndex * 7}px`,
                          backgroundColor: yearColors[year] || "#009879",
                        }}
                      title={`${year} ${month}: ${value} tCO₂e`}
                    />
                  );
                })}
              </div>

              <span className="text-[10px] text-slate-500 text-center mt-1">
                {month}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3 mt-4 text-xs">
        {activeYears.map((year, index) => (
          <div key={year} className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: yearColors[year] || "#009879" }}
            />
            <span>{year}</span>
          </div>
        ))}
      </div>
    </section>
  );
}