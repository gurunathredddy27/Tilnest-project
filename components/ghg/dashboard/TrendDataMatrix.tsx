export default function TrendDataMatrix({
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

  return (
    <section className="bg-white rounded-xl border p-4 mt-5">
      <div className="mb-4">
        <h3 className="font-semibold text-sm">Trend Data Matrix</h3>
        <p className="text-xs text-slate-500">
          Exact emissions values used for trend analysis.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50">
              <th className="border px-3 py-2 text-left">Year</th>

              {months.map((month) => (
                <th key={month} className="border px-3 py-2">
                  {month}
                </th>
              ))}

              <th className="border px-3 py-2">Total</th>
            </tr>
          </thead>

          <tbody>
            {activeYears.map((year) => {
              const yearData = trendData.find((item) => item.year === year);

              const values = months.map((month) => {
                const monthData = yearData?.months?.find(
                  (m: any) => m.month === month
                );

                return monthData?.emissions || 0;
              });

              const total = values.reduce((sum, value) => sum + value, 0);

              return (
                <tr key={year}>
                  <td className="border px-3 py-2 font-semibold">{year}</td>

                  {values.map((value, index) => (
                    <td key={index} className="border px-3 py-2 text-center">
                      {value.toFixed(2)}
                    </td>
                  ))}

                  <td className="border px-3 py-2 font-bold text-[#009879]">
                    {total.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}