"use client";

import { useState } from "react";
import type { ReportingStandard, MaterialityApproach, IndustryCodeType, IndustrySuggestions } from "@/lib/materiality";
import { REPORTING_STANDARDS, MATERIALITY_APPROACHES } from "@/lib/materiality";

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
  onAutoMapIndustry: () => void;
  mapping: boolean;
  suggestions: IndustrySuggestions | null;
};

export default function SetupTab({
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
  onAutoMapIndustry,
  mapping,
  suggestions,
}: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Company Details */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-md bg-[#0B8F72]/10 flex items-center justify-center">
            <svg className="w-3.5 h-3.5 text-[#0B8F72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h3 className="font-semibold text-[#0F2F4A]">Company Details</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company Name <span className="text-red-500">*</span>
            </label>
            <input
              value={company}
              disabled
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 bg-gray-50 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Assessment Year <span className="text-red-500">*</span>
            </label>
            <input
              value={financialYear}
              disabled
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 bg-gray-50 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Geography</label>
            <input
              value={geography}
              onChange={(e) => onGeographyChange(e.target.value)}
              placeholder="e.g Europe, Global"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-black placeholder:text-gray-500 outline-none focus:border-[#0B8F72] transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Industry Classification */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-7 h-7 rounded-md bg-[#0B8F72]/10 flex items-center justify-center">
            <svg className="w-3.5 h-3.5 text-[#0B8F72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
          </div>
          <h3 className="font-semibold text-[#0F2F4A]">Industry Classification</h3>
        </div>
        <p className="text-xs text-gray-500 mb-3">
          Enter a code or describe your business for AI mapping
        </p>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Code Type</label>
              <select
                value={industryCodeType}
                onChange={(e) => onIndustryCodeTypeChange(e.target.value as IndustryCodeType)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-black outline-none focus:border-[#0B8F72] transition-colors bg-white"
              >
                <option value="GICS">GICS</option>
                <option value="NACE">NACE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Industry Code</label>
              <input
                value={industryCode}
                onChange={(e) => onIndustryCodeChange(e.target.value)}
                placeholder="e.g. 15104050"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-black placeholder:text-gray-500 outline-none focus:border-[#0B8F72] transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-500">or describe your business</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          <div>
            <textarea
              value={industryDescription}
              onChange={(e) => onIndustryDescriptionChange(e.target.value)}
              placeholder="We manufacture electric vehicle batteries and operate mining operations..."
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-black placeholder:text-gray-500 outline-none focus:border-[#0B8F72] transition-colors resize-none"
            />
          </div>

          <button
            onClick={onAutoMapIndustry}
            disabled={mapping || !industryDescription.trim()}
            className="w-full border border-gray-200 text-gray-700 rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {mapping ? "Mapping..." : "Auto-Map Industry"}
          </button>

          {suggestions && (
            <div className="space-y-2">
              {suggestions.nace && (
                <div className="border border-gray-200 rounded-lg px-3 py-2 text-xs">
                  <span className="font-semibold text-gray-600">NACE</span>
                  <div className="text-gray-800">{suggestions.nace.label}</div>
                </div>
              )}
              {suggestions.gics && (
                <div className="border border-gray-200 rounded-lg px-3 py-2 text-xs">
                  <span className="font-semibold text-gray-600">GICS</span>
                  <div className="text-gray-800">{suggestions.gics.label}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Assessment Framework */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
        <h3 className="font-semibold text-[#0F2F4A] mb-3">
          Assessment Framework <span className="text-red-500">*</span>
        </h3>

        <div className="space-y-3">
          {REPORTING_STANDARDS.map((rs) => {
            const selected = standard === rs.value;
            return (
              <button
                key={rs.value}
                onClick={() => onStandardChange(rs.value)}
                className={`w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-all ${
                  selected
                    ? "border-[#0B8F72] bg-[#0B8F72]/5"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <div
                  className={`w-4 h-4 mt-0.5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    selected ? "border-[#0B8F72]" : "border-gray-300"
                  }`}
                >
                  {selected && <div className="w-2.5 h-2.5 rounded-full bg-[#0B8F72]" />}
                </div>
                <div>
                  <p className={`text-sm font-semibold ${selected ? "text-[#0B8F72]" : "text-gray-800"}`}>
                    {rs.label}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{rs.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Materiality Approach */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
        <h3 className="font-semibold text-[#0F2F4A] mb-3">
          Materiality Approach <span className="text-red-500">*</span>
        </h3>

        <div className="space-y-3">
          {MATERIALITY_APPROACHES.map((ma) => {
            const selected = approach === ma.value;
            return (
              <button
                key={ma.value}
                onClick={() => onApproachChange(ma.value)}
                className={`w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-all ${
                  selected
                    ? "border-[#0B8F72] bg-[#0B8F72]/5"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <div
                  className={`w-4 h-4 mt-0.5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    selected ? "border-[#0B8F72]" : "border-gray-300"
                  }`}
                >
                  {selected && <div className="w-2.5 h-2.5 rounded-full bg-[#0B8F72]" />}
                </div>
                <div>
                  <p className={`text-sm font-semibold ${selected ? "text-[#0B8F72]" : "text-gray-800"}`}>
                    {ma.label}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{ma.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
