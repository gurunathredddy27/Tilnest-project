"use client";

import { useState, useRef } from "react";
import { useCompany } from "@/context/CompanyContext";

type Props = {
  open: boolean;
  onClose: () => void;
  onImportComplete: () => void;
};

export default function ImportSoldProductsModal({
  open,
  onClose,
  onImportComplete,
}: Props) {
  const { company } = useCompany();
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{
    imported: number;
    errors: number;
    errorDetails: string[];
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const downloadTemplate = () => {
    const headers = [
      "productName",
      "productId",
      "isIntermediate",
      "energyType",
      "indirectEnergy",
      "isPhysicalProduct",
      "companyId",
      "financialYear",
      "cat10Tier",
      "cat10Tier1Energy",
      "cat10Tier1GridFactor",
      "cat10Tier1AllocationPct",
      "cat10Tier2Mass",
      "cat10Tier2IndustryFactor",
      "cat10Tier3Revenue",
      "cat10Tier3EeioFactor",
      "cat11Pathway",
      "cat11UnitsSold",
      "cat11ActiveHours",
      "cat11ActiveKW",
      "cat11StandbyHours",
      "cat11StandbyKW",
      "cat11OperatingDays",
      "cat11Lifespan",
      "cat11GridFactor",
      "cat11GasCapacity",
      "cat11AnnualLeakRate",
      "cat11GWP",
      "cat11VolumeSold",
      "cat11CombustionFactor",
      "cat11EnergyPerAction",
      "cat11ActionsOverLifespan",
      "cat12Tier",
      "cat12ProductMass",
      "cat12PackagingMass",
      "cat12TransportKm",
      "cat12FreightFactor",
      "cat12UnitsRecovered",
      "cat12RecyclingFactor",
      "cat12UnitsSold",
    ];

    const sampleRow = [
      "Industrial Pump",
      "SKU-001",
      "true",
      "CONSUMES_POWER",
      "false",
      "true",
      "default",
      "FY2026",
      "TIER_1",
      "50000",
      "0.5",
      "100",
      "",
      "",
      "",
      "",
      "A",
      "1000",
      "8",
      "15",
      "16",
      "0.5",
      "250",
      "5",
      "0.5",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "TIER_1",
      "150",
      "5",
      "100",
      "0.00062",
      "800",
      "0.05",
      "",
    ];

    const csvContent = [headers.join(","), sampleRow.join(",")].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sold_products_import_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (!file) return;
    setImporting(true);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("company", company);
      const res = await fetch(`/api/ghg/sold-products/import?company=${encodeURIComponent(company)}&financialYear=FY2026`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setResult({
        imported: 0,
        errors: 1,
        errorDetails: [String(err)],
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#0f2f4a]">
            Import Sold Products
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        <button
          onClick={downloadTemplate}
          className="mb-4 w-full rounded-lg border border-[#007a5a] px-4 py-2 text-sm font-medium text-[#007a5a] transition hover:bg-green-50"
        >
          Download CSV Template
        </button>

        {!result && (
          <div
            className="mb-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-8 transition hover:border-[#007a5a]"
            onClick={() => fileRef.current?.click()}
          >
            <svg
              className="mb-2 h-8 w-8 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <span className="text-sm text-gray-500">
              {file ? file.name : "Click to upload CSV"}
            </span>
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setFile(f);
              }}
            />
          </div>
        )}

        {file && !result && (
          <button
            onClick={handleUpload}
            disabled={importing}
            className="w-full rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00694e] disabled:opacity-50"
          >
            {importing ? "Importing..." : "Upload & Import"}
          </button>
        )}

        {result && (
          <div className="space-y-3">
            <div
              className={`rounded-lg p-4 text-center ${
                result.errors > 0
                  ? "bg-yellow-50 text-yellow-800"
                  : "bg-green-50 text-green-800"
              }`}
            >
              <p className="text-lg font-semibold">
                {result.imported} imported
                {result.errors > 0 && `, ${result.errors} errors`}
              </p>
            </div>
            {result.errorDetails?.length > 0 && (
              <div className="max-h-32 overflow-y-auto rounded bg-red-50 p-3 text-xs text-red-700">
                {result.errorDetails.map((e, i) => (
                  <p key={i}>{e}</p>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setFile(null);
                  setResult(null);
                  onImportComplete();
                }}
                className="flex-1 rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white"
              >
                Done
              </button>
              <button
                onClick={() => {
                  setFile(null);
                  setResult(null);
                }}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600"
              >
                Import More
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
