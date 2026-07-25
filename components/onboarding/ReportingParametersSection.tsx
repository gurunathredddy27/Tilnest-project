 "use client";

import { ClipboardList } from "lucide-react";

type Props = {
  reportingYearStart: string;
  setReportingYearStart: (value: string) => void;
  currency: string;
  setCurrency: (value: string) => void;
  frameworks: string[];
  setFrameworks: React.Dispatch<React.SetStateAction<string[]>>;
  materialityApproach: string;
  setMaterialityApproach: (value: string) => void;
};

export default function ReportingParametersSection({
  reportingYearStart,
  setReportingYearStart,
  currency,
  setCurrency,
  frameworks,
  setFrameworks,
  materialityApproach,
  setMaterialityApproach,
}: Props) {
  const toggleFramework = (framework: string) => {
    setFrameworks((prev) =>
      prev.includes(framework)
        ? prev.filter((item) => item !== framework)
        : [...prev, framework]
    );
  };

  return (
  <>
  
    {/* ASSESSMENT FRAMEWORK CARD */}
    <section className="bg-white border rounded-xl p-6 min-h-[300px] shadow-sm">
      <div className="flex items-center gap-2 mb-5">
        <ClipboardList size={17} className="text-[#16b985]" />
        <h3 className="text-[16px] font-semibold">Assessment Framework *</h3>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-5">
  <div>
    <label className="text-[13px] font-semibold mb-1 block">
      Financial Year Start *
    </label>
    <input
      type="date"
      className="input"
      value={reportingYearStart}
      onChange={(e) => setReportingYearStart(e.target.value)}
    />
  </div>

  <div>
    <label className="text-[13px] font-semibold mb-1 block">
      Currency *
    </label>
    <select
      className="input"
      value={currency}
      onChange={(e) => setCurrency(e.target.value)}
    >
      <option value="AUD">AUD</option>
      <option value="USD">USD</option>
      <option value="EUR">EUR</option>
      <option value="GBP">GBP</option>
      <option value="INR">INR</option>
    </select>
  </div>
</div>
      

      <div className="space-y-3">
        {[
          ["GRI", "Global Reporting Initiative"],
          ["ISSB", "International Sustainability Standards Board"],
          ["ESRS", "European Sustainability Reporting Standards"],
        ].map(([key, desc]) => (
          <button
            key={key}
            type="button"
            onClick={() => toggleFramework(key)}
            className={`w-full border rounded-lg px-4 py-3 text-left flex gap-3 items-center ${
              frameworks.includes(key)
                ? "border-[#16b985] bg-[#ecfff7]"
                : "border-gray-200 bg-white"
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full border ${
                frameworks.includes(key)
                  ? "bg-[#16b985] border-[#16b985]"
                  : "border-gray-300"
              }`}
            />
            <div>
              <p className="text-[13px] font-semibold">{key}</p>
              <p className="text-[11px] text-gray-500">{desc}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
    


    {/* MATERIALITY APPROACH CARD
    <section className="bg-white border rounded-xl p-6 min-h-[300px] shadow-sm">
      <h3 className="text-[16px] font-semibold mb-5">
        Materiality Approach *
      </h3>

      <div className="space-y-3">
        {[
          [
            "Double Materiality",
            "Assess both impact on people/planet and financial risk to the company",
          ],
          [
            "Single — Impact Only",
            "Focus on outward impacts on environment and society",
          ],
          [
            "Single — Financial Only",
            "Focus on inward financial risks and opportunities",
          ],
        ].map(([title, desc]) => (
          <button
            key={title}
            type="button"
            onClick={() => setMaterialityApproach(title)}
            className={`w-full border rounded-lg px-4 py-3 text-left flex gap-3 items-center ${
              materialityApproach === title
                ? "border-[#16b985] bg-[#ecfff7]"
                : "border-gray-200 bg-white"
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full border ${
                materialityApproach === title
                  ? "bg-[#16b985] border-[#16b985]"
                  : "border-gray-300"
              }`}
            />
            <div>
              <p className="text-[13px] font-semibold">{title}</p>
              <p className="text-[11px] text-gray-500">{desc}</p>
            </div>
          </button>
        ))}
        
      </div>
    </section> */}
  </>
);
}