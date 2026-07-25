"use client";

import { useState, useRef } from "react";
import { useCompany } from "@/context/CompanyContext";

type Props = { open: boolean; onClose: () => void; onImportComplete: () => void };

export default function ImportLeasedAssetsModal({ open, onClose, onImportComplete }: Props) {
  const { company } = useCompany();
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ imported: number; errors: number; errorDetails: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const downloadTemplate = () => {
    const headers = [
      "assetCategory","tier","label","financialYear","company","userEmail","monthsActive",
      "controlMethod","assetDirection","leaseType","hasOperationalControl",
      "energyKWh","gridEF","refrigerantKg","gwp","subMeterScope",
      "leasedAreaSqm","totalBuildingAreaSqm","buildingType",
      "facilityPostcode",
      "annualLeaseCost","currency","taxIncluded","spendYear",
      "fuelVolume","fuelType","kWh",
      "annualOperatingHours","powerSizeKW","equipmentCategory",
    ];
    const row = [
      "REAL_ESTATE","TIER_2","Imported lease","FY2026","My Company","user@co.com","12",
      "FINANCIAL_CONTROL","UPSTREAM","OPERATING","",
      "","","","","",
      "500","","OFFICE",
      "EC1A1BB",
      "50000","GBP","true","2026",
      "","","",
      "","","",
    ];
    const csv = [headers.join(","), row.join(",")].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "leased_assets_import_template.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (!file) return;
    setImporting(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("company", company);
      const res = await fetch(`/api/ghg/leased-assets/import?company=${encodeURIComponent(company)}&financialYear=FY2026`, {
        method: "POST", body: fd,
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setResult({ imported: 0, errors: 1, errorDetails: [String(err)] });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#0f2f4a]">Import Leased Assets Data</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>

        <button onClick={downloadTemplate}
          className="mb-4 w-full rounded-lg border border-[#007a5a] px-4 py-2 text-sm font-medium text-[#007a5a] transition hover:bg-green-50">
          Download CSV Template
        </button>

        {!result && (
          <div onClick={() => fileRef.current?.click()}
            className="mb-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-8 transition hover:border-[#007a5a]">
            <svg className="mb-2 h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <span className="text-sm text-gray-500">{file ? file.name : "Click to upload CSV"}</span>
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
          </div>
        )}

        {file && !result && (
          <button onClick={handleUpload} disabled={importing}
            className="w-full rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00694e] disabled:opacity-50">
            {importing ? "Importing..." : "Upload & Import"}
          </button>
        )}

        {result && (
          <div className="space-y-3">
            <div className={`rounded-lg p-4 text-center ${result.errors > 0 ? "bg-yellow-50 text-yellow-800" : "bg-green-50 text-green-800"}`}>
              <p className="text-lg font-semibold">{result.imported} imported{result.errors > 0 ? `, ${result.errors} errors` : ""}</p>
            </div>
            {result.errorDetails?.length > 0 && (
              <div className="max-h-32 overflow-y-auto rounded bg-red-50 p-3 text-xs text-red-700">
                {result.errorDetails.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={() => { setFile(null); setResult(null); onImportComplete(); }}
                className="flex-1 rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white">Done</button>
              <button onClick={() => { setFile(null); setResult(null); }}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600">Import More</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
