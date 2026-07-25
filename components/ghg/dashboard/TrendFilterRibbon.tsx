"use client";

type TrendFilterRibbonProps = {
  location: string;
  setLocation: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  selectedYears: string[];
  setSelectedYears: (value: string[]) => void;
  calendarMode: "financial" | "calendar";
  setCalendarMode: (value: "financial" | "calendar") => void;
  availableYears: string[];
};

export default function TrendFilterRibbon({
  location,
  setLocation,
  category,
  setCategory,
  selectedYears,
  setSelectedYears,
  calendarMode,
  setCalendarMode,
  availableYears,
}: TrendFilterRibbonProps) {
  const years =
    availableYears.length > 0
      ? availableYears
      : ["FY2026", "FY2025", "FY2024", "FY2023", "FY2022", "FY2021"];

  const toggleYear = (year: string) => {
    if (selectedYears.includes(year)) {
      setSelectedYears(selectedYears.filter((y) => y !== year));
    } else {
      setSelectedYears([...selectedYears, year]);
    }
  };

  return (
    <section className="bg-white rounded-xl border p-4 mt-5">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-semibold text-sm">Trend Filter Ribbon</h3>
          <p className="text-xs text-slate-500">
            Compare emissions trends across location, category and reporting
            years.
          </p>
        </div>

        <div className="flex bg-slate-100 rounded-full p-1 text-xs">
          <button
            onClick={() => setCalendarMode("financial")}
            className={`px-3 py-1 rounded-full ${
              calendarMode === "financial"
                ? "bg-[#009879] text-white"
                : "text-slate-500"
            }`}
          >
            Financial
          </button>

          <button
            onClick={() => setCalendarMode("calendar")}
            className={`px-3 py-1 rounded-full ${
              calendarMode === "calendar"
                ? "bg-[#009879] text-white"
                : "text-slate-500"
            }`}
          >
            Calendar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_1fr_2fr] gap-4 items-end">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Location
          </label>

          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-xs bg-white outline-none focus:border-[#009879]"
          >
            <option>All Locations</option>
            <option>Australia Plant</option>
            <option>Shanghai Factory</option>
            <option>European Division</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Category
          </label>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-xs bg-white outline-none focus:border-[#009879]"
          >
            <option>Electricity</option>
            <option>Refrigerants</option>
            <option>Fuel Combustion</option>
            <option>Business Travel</option>
            <option>Waste</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Years
          </label>

          <div className="flex flex-wrap gap-2">
            {years.map((year) => (
              <button
                key={year}
                onClick={() => toggleYear(year)}
                className={`px-3 py-2 rounded-lg border text-xs ${
                  selectedYears.includes(year)
                    ? "border-[#009879] bg-green-50 text-[#007a5f]"
                    : "border-slate-200 text-slate-500 hover:border-[#009879]"
                }`}
              >
                {year.replace("FY20", "FY")}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}