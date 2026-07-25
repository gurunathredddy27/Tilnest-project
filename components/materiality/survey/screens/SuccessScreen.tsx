"use client";

import type { SurveyTrack } from "@/lib/materiality";
import { TRACK_COLORS } from "@/lib/materiality";

type SuccessScreenProps = {
  track: SurveyTrack;
  topicCount: number;
  companyName: string;
  submittedAt: string;
};

export default function SuccessScreen({ track, topicCount, companyName, submittedAt }: SuccessScreenProps) {
  const tc = TRACK_COLORS[track];
  const date = new Date(submittedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#f5f6f8] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 sm:p-10 max-w-md w-full text-center">
        {/* Green checkmark */}
        <div className="w-16 h-16 rounded-full bg-[#0B8F72]/10 flex items-center justify-center mx-auto mb-5">
          <svg className="w-8 h-8 text-[#0B8F72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 className="text-xl font-bold text-[#0F2F4A] mb-2">Assessment Submitted</h1>
        <p className="text-sm text-gray-500 mb-6">
          Thank you for contributing to {companyName}&apos;s materiality assessment.
        </p>

        {/* Summary card */}
        <div className="bg-[#f5f6f8] rounded-xl p-5 mb-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Topics Rated</span>
            <span className="text-sm font-bold text-[#0F2F4A]">{topicCount}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Assessment Track</span>
            <span className={`text-sm font-bold capitalize ${tc.text}`}>{track}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Submitted</span>
            <span className="text-sm font-semibold text-[#0F2F4A]">{date}</span>
          </div>
        </div>

        <p className="text-xs text-gray-400 mb-5">
          Your responses are confidential and will be used only for this materiality assessment.
        </p>

        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") window.close();
          }}
          className="w-full bg-[#0F2F4A] text-white rounded-xl py-3 text-sm font-semibold hover:bg-[#0F2F4A]/90 transition-colors cursor-pointer"
        >
          Close Window
        </button>
        <p className="text-[11px] text-gray-400 mt-2">
          If the window does not close, you can safely close this tab.
        </p>
      </div>
    </div>
  );
}
