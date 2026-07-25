"use client";

import { useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  ChevronDown,
  Download,
  FileText,
  FileSpreadsheet,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import {
  ReportingFramework,
  FRAMEWORK_LABELS,
} from "@/lib/ghg/reporting";

type HeaderBarProps = {
  framework: ReportingFramework;
  status: string;
  isSaving: boolean;
  lastSaved: Date | null;
  onExport: (format: string) => void;
  onBack: () => void;
  onChangeFramework?: () => void;
};

const STATUS_BADGES: Record<string, string> = {
  draft: "bg-yellow-100 text-yellow-700",
  review: "bg-blue-100 text-blue-700",
  final: "bg-green-100 text-green-700",
};

const EXPORT_OPTIONS = [
  { label: "Word Document", icon: FileText, format: "word" },
  { label: "PDF", icon: FileText, format: "pdf" },
  { label: "Raw Data (CSV)", icon: FileSpreadsheet, format: "csv" },
];

export default function HeaderBar({
  framework,
  status,
  isSaving,
  lastSaved,
  onExport,
  onBack,
  onChangeFramework,
}: HeaderBarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200 sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-sm font-semibold text-gray-900">
          {FRAMEWORK_LABELS[framework]}
        </h1>
        <span
          className={`text-[10px] font-medium px-2 py-0.5 rounded-full uppercase ${
            STATUS_BADGES[status] ?? "bg-gray-100 text-gray-600"
          }`}
        >
          {status}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          {isSaving ? (
            <>
              <Loader2 className="w-3.5 h-3.5 text-yellow-500 animate-spin" />
              <span>Saving...</span>
            </>
          ) : lastSaved ? (
            <>
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span>Saved {lastSaved.toLocaleTimeString()}</span>
            </>
          ) : null}
        </div>

        {onChangeFramework && (
          <button
            onClick={onChangeFramework}
            className="px-3 py-1.5 text-xs font-medium text-gray-600
              bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Change Framework
          </button>
        )}

        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700
              bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-30">
              {EXPORT_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => {
                    setDropdownOpen(false);
                    onExport(opt.format);
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <opt.icon className="w-4 h-4 text-gray-400" />
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
