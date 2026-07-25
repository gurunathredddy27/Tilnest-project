"use client";

import { FileText } from "lucide-react";

export default function ReportCard({
  title,
  description,
  status,
  onClick,
  selected,
}: {
  title: string;
  description: string;
  status: string;
  onClick: () => void;
  selected: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        rounded-xl p-5 text-left transition-all
        ${
          selected
            ? "border-2 border-[#009879] bg-green-50/30 shadow-md"
            : "bg-white border hover:border-[#009879] hover:shadow-md"
        }
      `}
    >
      <div className="w-9 h-9 rounded-lg bg-green-50 text-[#009879] flex items-center justify-center mb-4">
        <FileText size={18} />
      </div>

      <h3 className="text-sm font-semibold mb-1">{title}</h3>
      <p className="text-xs text-slate-500 min-h-[38px]">{description}</p>

      <div className="mt-4">
        <span
          className={`text-[11px] px-2 py-1 rounded-full ${
            status === "Ready"
              ? "bg-green-50 text-green-700"
              : "bg-orange-50 text-orange-600"
          }`}
        >
          {status}
        </span>
      </div>
    </button>
  );
}