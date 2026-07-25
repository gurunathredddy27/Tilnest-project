"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import type { SurveyTrack, MaterialityApproach } from "@/lib/materiality";
import { TRACK_COLORS } from "@/lib/materiality";

type WelcomeScreenProps = {
  companyName: string;
  financialYear: string;
  stakeholderGroupName: string;
  approach: MaterialityApproach | null;
  bucketTypes: string[];
  onStart: (track: SurveyTrack) => void;
};

const STEPS = [
  {
    num: "01",
    title: "Rate each sustainability topic",
    desc: "across relevant dimensions using the 1\u20135 scale.",
  },
  {
    num: "02",
    title: "Complete all topics at your own pace",
    desc: "\u2014 progress is saved automatically.",
  },
  {
    num: "03",
    title: "Review and edit any response",
    desc: "before final submission.",
  },
];

const TRACK_META: Record<string, { icon: ReactNode; fullDesc: string }> = {
  impact: {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 17 3.5s1.5 2 2.5 3.5A10 10 0 0 1 11 20Z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 20v-7.5" />
      </svg>
    ),
    fullDesc: "Environmental & social effects",
  },
  financial: {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    fullDesc: "Risk & enterprise value",
  },
  combined: {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    ),
    fullDesc: "Full double materiality",
  },
};

function getAvailableTracks(): { track: SurveyTrack; label: string }[] {
  return [
    { track: "impact", label: "Impact" },
    { track: "financial", label: "Financial" },
    { track: "combined", label: "Combined" },
  ];
}

export default function WelcomeScreen({
  companyName,
  financialYear,
  stakeholderGroupName,
  approach,
  bucketTypes,
  onStart,
}: WelcomeScreenProps) {
  const tracks = getAvailableTracks();
  const [selected, setSelected] = useState<SurveyTrack>("combined");

  return (
    <div className="min-h-screen bg-[#f5f6f8]">
      {/* ── Dark header ── */}
      <div className="bg-[#0F2F4A]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-16 sm:pb-20 text-center">
          {/* Company name — small */}
          <p className="text-white/50 text-sm font-medium tracking-wide">
            {companyName}
          </p>

          {/* Year — smaller */}
          <p className="text-white/30 text-xs mt-1.5">
            {financialYear} Assessment Cycle
          </p>

          {/* Main heading — large and prominent */}
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-6 mb-4 leading-tight">
            Materiality Assessment Survey
          </h1>

          {/* Explanatory text */}
          <p className="text-white/45 text-sm leading-relaxed max-w-md mx-auto">
            You have been identified as a key external stakeholder. Your input
            directly shapes how we prioritize sustainability topics affecting
            both people and enterprise value.
          </p>

          {/* Stakeholder group */}
          {stakeholderGroupName && (
            <p className="text-white/25 text-xs mt-4">
              Invited as: {stakeholderGroupName}
            </p>
          )}
        </div>
      </div>

      {/* ── Content cards ── */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-8">

        {/* ── Track selector ── */}
        <div className="mb-6">
          <h2 className="text-sm font-bold text-[#0F2F4A] uppercase tracking-wider mb-4 px-1">
            Your Assessment Track
          </h2>

          {/* Horizontal track cards */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            {tracks.map((t) => {
              const tc = TRACK_COLORS[t.track];
              const meta = TRACK_META[t.track];
              const isSelected = selected === t.track;
              return (
                <button
                  key={t.track}
                  type="button"
                  onClick={() => setSelected(t.track)}
                  className={`
                    flex flex-col items-center text-center
                    rounded-2xl border-2 p-4 sm:p-5
                    transition-all duration-200 cursor-pointer
                    ${isSelected ? `${tc.border} bg-white shadow-md` : "border-gray-200 bg-white hover:border-gray-300"}
                  `}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${isSelected ? tc.badge : "bg-gray-100 text-gray-400"}`}>
                    {meta.icon}
                  </div>
                  <span className={`text-sm font-bold ${isSelected ? tc.text : "text-[#0F2F4A]"}`}>
                    {t.label}
                  </span>
                  <span className="text-[11px] text-gray-400 mt-1 leading-snug">
                    {meta.fullDesc}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Single Begin Assessment button */}
          <button
            type="button"
            onClick={() => onStart(selected)}
            className="w-full bg-[#0B8F72] text-white rounded-xl py-3.5 text-sm font-semibold hover:bg-[#0B8F72]/90 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            Begin Assessment
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* ── How It Works ── */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 mb-8">
          <h2 className="text-sm font-bold text-[#0F2F4A] uppercase tracking-wider mb-5">
            How It Works
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {STEPS.map((step) => (
              <div key={step.num} className="flex gap-3">
                <span className="flex-shrink-0 text-lg font-bold text-[#0B8F72]/40">
                  {step.num}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#0F2F4A]">{step.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="text-xs text-gray-400 text-center pb-8">
          Your responses are confidential and will be used only for this materiality assessment.
        </p>
      </div>
    </div>
  );
}
