"use client";

import { FrameworkSection, ReportSection } from "@/lib/ghg/reporting";

type SectionNavProps = {
  sections: FrameworkSection[];
  activeSection: string;
  sectionStatuses: Record<string, ReportSection["status"]>;
  onSelect: (id: string) => void;
};

const STATUS_DOT: Record<string, string> = {
  empty: "bg-gray-300",
  ai_draft: "bg-blue-500",
  edited: "bg-green-500",
  approved: "bg-emerald-500",
};

export default function SectionNav({
  sections,
  activeSection,
  sectionStatuses,
  onSelect,
}: SectionNavProps) {
  return (
    <div className="flex items-center gap-1 px-4 py-2 bg-gray-50 border-b border-gray-200 overflow-x-auto">
      {sections.map((section) => {
        const isActive = section.id === activeSection;
        const status = sectionStatuses[section.id] ?? "empty";
        return (
          <button
            key={section.id}
            onClick={() => onSelect(section.id)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              isActive
                ? "bg-[#009879] text-white"
                : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isActive ? "bg-white/80" : STATUS_DOT[status]
              }`}
            />
            {section.title}
          </button>
        );
      })}
    </div>
  );
}
