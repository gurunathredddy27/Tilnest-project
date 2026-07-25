"use client";

import { useState, useRef } from "react";
import { Upload, Download, X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
  company?: string;
};

const TEMPLATE_COLUMNS = [
  "path",
  "activityDate",
  "facilityLocationId",
  "equipmentId",
  "refrigerantType",
  "unit",
  "amountAdded",
  "equipmentTotalCapacity",
  "amountRecovered",
  "equipmentCategory",
  "monthsActive",
];

const EXAMPLE_ROW = [
  "A",
  "2026-03-15",
  "MEL-HQ-01",
  "HVAC-001",
  "R-410A",
  "kg",
  "12.5",
  "",
  "",
  "",
  "",
];

function generateCsvTemplate(): string {
  const header = TEMPLATE_COLUMNS.join(",");
  const example = EXAMPLE_ROW.join(",");
  return `${header}\n${example}\n`;
}

export default function ImportRefrigerantModal({
  open,
  onClose,
  onImported,
  company: propCompany,
}: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{
    success: number;
    errors: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const dropped = Array.from(e.dataTransfer.files).filter(
      (f) =>
        f.name.endsWith(".csv") ||
        f.name.endsWith(".xlsx") ||
        f.name.endsWith(".xls")
    );
    if (dropped.length > 0) setFiles(dropped);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    setFiles(selected);
  };

  const handleDownloadTemplate = () => {
    const csv = generateCsvTemplate();
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "refrigerant_import_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setImporting(true);
    setResult(null);

    const formData = new FormData();
    const companyValue =
      propCompany ||
      localStorage.getItem("impersonatedTenant") ||
      localStorage.getItem("companyId") ||
      localStorage.getItem("company") ||
      "default";

    formData.append("file", files[0]);
    formData.append("company", companyValue);
    formData.append(
      "userEmail",
      localStorage.getItem("userEmail") || ""
    );
    formData.append(
      "financialYear",
      localStorage.getItem("reportingYear") || "FY2026"
    );

    try {
      const fy = localStorage.getItem("reportingYear") || "FY2026";
      const res = await fetch(`/api/ghg/refrigerants/import?financialYear=${encodeURIComponent(fy)}`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      setResult(data);
      if (data.success > 0) {
        onImported();
      }
    } catch {
      setResult({ success: 0, errors: ["Server error during import"] });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl w-[520px] max-h-[90vh] overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-semibold text-[#0f2f4a]">
            Bulk Upload — Refrigerants
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-black"
          >
            <X size={20} />
          </button>
        </div>

        {/* Template download */}
        <div className="border border-[#007a5a] rounded-lg p-4 mb-5">
          <p className="text-sm font-semibold text-[#0f2f4a] mb-1">
            Download CSV Template
          </p>
          <p className="text-xs text-gray-500 mb-3">
            {TEMPLATE_COLUMNS.length} columns · includes example rows
          </p>
          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-2 text-sm text-[#007a5a] border border-[#007a5a] rounded-md px-3 py-1.5 hover:bg-[#f8fffb]"
          >
            <Download size={14} />
            Template
          </button>
        </div>

        {/* Drop zone */}
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-[#007a5a] transition cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={handleFileSelect}
          />
          <Upload size={32} className="mx-auto text-gray-400 mb-3" />
          <p className="text-sm text-gray-600 font-medium">
            Drag & drop your CSV here or browse
          </p>
          <p className="text-xs text-gray-400 mt-1">
            CSV or XLSX · max 10MB
          </p>
        </div>

        {files.length > 0 && (
          <div className="mt-3 text-sm text-[#0f2f4a] bg-gray-50 rounded-md px-3 py-2">
            {files[0].name} ({(files[0].size / 1024).toFixed(1)} KB)
          </div>
        )}

        {result && (
          <div className="mt-4 border rounded-lg p-3 text-sm">
            <p className="font-semibold text-[#0f2f4a]">
              Import Result
            </p>
            <p className="text-[#007a5a]">
              {result.success} record(s) imported successfully
            </p>
            {result.errors.length > 0 && (
              <div className="mt-2 max-h-[120px] overflow-y-auto">
                {result.errors.map((err, i) => (
                  <p key={i} className="text-red-600 text-xs">
                    {err}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="border border-gray-300 rounded-md px-4 py-2 text-sm text-gray-600"
          >
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={files.length === 0 || importing}
            className="bg-[#007a5a] text-white rounded-md px-4 py-2 text-sm disabled:opacity-50"
          >
            {importing ? "Uploading..." : "Upload & Import"}
          </button>
        </div>
      </div>
    </div>
  );
}
