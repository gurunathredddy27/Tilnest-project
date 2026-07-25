"use client";

import { useState } from "react";
import type { CompanyProfileTab, ReportingStandard, MaterialityApproach, IndustryCodeType, Activity, IndustrySuggestions } from "@/lib/materiality";
import SetupTab from "../widgets/SetupTab";
import ValueChainTab from "../widgets/ValueChainTab";
import StepFooter from "../widgets/StepFooter";

type Props = {
  company: string;
  financialYear: string;
  geography: string;
  onGeographyChange: (v: string) => void;
  standard: ReportingStandard;
  onStandardChange: (v: ReportingStandard) => void;
  approach: MaterialityApproach;
  onApproachChange: (v: MaterialityApproach) => void;
  industryCodeType: IndustryCodeType;
  onIndustryCodeTypeChange: (v: IndustryCodeType) => void;
  industryCode: string;
  onIndustryCodeChange: (v: string) => void;
  industryDescription: string;
  onIndustryDescriptionChange: (v: string) => void;
  activities: Activity[];
  onActivitiesChange: (activities: Activity[]) => void;
  onAutoMapIndustry: () => void;
  mapping: boolean;
  suggestions: IndustrySuggestions | null;
  onAutoPopulate: () => void;
  populating: boolean;
  onContinue: () => void;
  onBack: () => void;
  isFirstStep: boolean;
};

const TABS: { key: CompanyProfileTab; label: string }[] = [
  { key: "SETUP", label: "Slide 1: Setup" },
  { key: "VALUE_CHAIN", label: "Slide 2: Value Chain" },
];

export default function CompanyProfileStep({
  company,
  financialYear,
  geography,
  onGeographyChange,
  standard,
  onStandardChange,
  approach,
  onApproachChange,
  industryCodeType,
  onIndustryCodeTypeChange,
  industryCode,
  onIndustryCodeChange,
  industryDescription,
  onIndustryDescriptionChange,
  activities,
  onActivitiesChange,
  onAutoMapIndustry,
  mapping,
  suggestions,
  onAutoPopulate,
  populating,
  onContinue,
  onBack,
  isFirstStep,
}: Props) {
  const [activeTab, setActiveTab] = useState<CompanyProfileTab>("SETUP");

  return (
    <div className="space-y-4">
      {/* Internal Tabs */}
      <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              activeTab === tab.key
                ? "bg-white text-[#0F2F4A] shadow-sm"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "SETUP" ? (
        <>
          <div>
            <h1 className="text-lg font-bold text-[#0F2F4A]">Company Profiling</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Set up your assessment details and materiality approach
            </p>
          </div>

          <SetupTab
            company={company}
            financialYear={financialYear}
            geography={geography}
            onGeographyChange={onGeographyChange}
            standard={standard}
            onStandardChange={onStandardChange}
            approach={approach}
            onApproachChange={onApproachChange}
            industryCodeType={industryCodeType}
            onIndustryCodeTypeChange={onIndustryCodeTypeChange}
            industryCode={industryCode}
            onIndustryCodeChange={onIndustryCodeChange}
            industryDescription={industryDescription}
            onIndustryDescriptionChange={onIndustryDescriptionChange}
            onAutoMapIndustry={onAutoMapIndustry}
            mapping={mapping}
            suggestions={suggestions}
          />

          {/* Bottom Navigation */}
          <div className="flex justify-end pt-4">
            <button
              onClick={() => setActiveTab("VALUE_CHAIN")}
              className="bg-[#0B8F72] text-white rounded-lg px-5 py-2 text-sm font-medium hover:bg-[#0B8F72]/90 transition-colors"
            >
              Continue to Value Chain
            </button>
          </div>
        </>
      ) : (
        <>
          <ValueChainTab
            activities={activities}
            onActivitiesChange={onActivitiesChange}
            onAutoPopulate={onAutoPopulate}
            populating={populating}
            industryCode={industryCode}
          />

          {/* Bottom Navigation */}
          <StepFooter
            onBack={onBack}
            onContinue={onContinue}
            isFirstStep={isFirstStep}
          />
        </>
      )}
    </div>
  );
}
