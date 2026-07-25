import MiniReportBox from "./MiniReportBox";

export default function AuditEvidencePackReport({
  summary,
}: {
  summary: any;
}) {
  return (
    <div className="space-y-5 text-xs text-slate-700">
      <div>
        <h3 className="text-sm font-bold text-[#0f2f4a] mb-2">
          Audit Evidence Pack
        </h3>

        <p className="leading-6">
          This pack summarizes the evidence required to support GHG inventory
          assurance and internal review.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <MiniReportBox
          label="Inventory Coverage"
          value={`${summary.dataCoverage}%`}
        />

        <MiniReportBox
          label="Total Emissions"
          value={`${summary.total.toFixed(2)} tCO₂e`}
        />

        <MiniReportBox
          label="Evidence Status"
          value="Pending"
        />
      </div>

      <div className="border rounded-lg overflow-hidden bg-white">
        <div className="grid grid-cols-[2fr_1fr_1fr] bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500">
          <span>Evidence Area</span>
          <span>Status</span>
          <span>Required Action</span>
        </div>

        {[
          ["Activity Data", "Pending", "Upload source files"],
          ["Emission Factors", "Pending", "Validate factor source"],
          ["Calculation Methodology", "Draft", "Review formulas"],
          ["Approval History", "Pending", "Capture reviewer sign-off"],
        ].map(([area, status, action]) => (
          <div
            key={area}
            className="grid grid-cols-[2fr_1fr_1fr] px-4 py-3 border-t"
          >
            <span className="font-semibold text-[#0f2f4a]">
              {area}
            </span>

            <span>{status}</span>

            <span className="text-slate-500">
              {action}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}