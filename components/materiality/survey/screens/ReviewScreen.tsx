"use client";

import { useMemo, useState } from "react";
import type { SurveyTrack, SurveyActivityRating, SurveyRatingScale } from "@/lib/materiality";
import { RATING_TILE_LABELS, TRACK_COLORS } from "@/lib/materiality";
import { isTopicEmpty, isTopicComplete } from "@/lib/materiality/survey-state";
import IncompleteWarning from "../widgets/IncompleteWarning";
import TrackBadge from "../widgets/TrackBadge";

type ActivityItem = { id: string; label: string; segment: string };

type ReviewScreenProps = {
  topics: ActivityItem[];
  ratings: SurveyActivityRating[];
  track: SurveyTrack;
  onJumpToTopic: (index: number) => void;
  onSubmit: () => void;
  submitting: boolean;
  submitError: string;
};

const SEGMENT_DOTS: Record<string, string> = {
  UPSTREAM: "bg-amber-400",
  OPERATIONS: "bg-blue-400",
  DOWNSTREAM: "bg-emerald-400",
};

function ScoreBadge({ value, track }: { value: SurveyRatingScale | undefined; track: "impact" | "financial" }) {
  if (value === undefined) {
    return <span className="text-xs text-gray-400 italic">Not rated</span>;
  }
  const color =
    value <= 2
      ? "bg-green-50 text-green-700"
      : value === 3
        ? "bg-amber-50 text-amber-700"
        : "bg-red-50 text-red-700";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${color}`}>
      <span>{value}</span>
      <span className="font-normal opacity-70">{RATING_TILE_LABELS[value]}</span>
    </span>
  );
}

export default function ReviewScreen({
  topics,
  ratings,
  track,
  onJumpToTopic,
  onSubmit,
  submitting,
  submitError,
}: ReviewScreenProps) {
  const tc = TRACK_COLORS[track];
  const showImpact = track === "impact" || track === "combined";
  const showFinancial = track === "financial" || track === "combined";
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);

  const completedCount = useMemo(
    () => topics.filter((t) => isTopicComplete(ratings.find((r) => r.activityId === t.id), track)).length,
    [topics, ratings, track]
  );

  return (
    <div className="min-h-screen bg-[#f5f6f8]">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <TrackBadge track={track} size="md" />
              </div>
              <h1 className="text-lg font-bold text-[#0F2F4A]">Review Your Responses</h1>
              <p className="text-xs text-gray-500 mt-0.5">
                {completedCount}/{topics.length} topics rated
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {/* Incomplete warning */}
        <IncompleteWarning
          topics={topics}
          ratings={ratings}
          track={track}
          onJumpTo={(i) => {
            onJumpToTopic(i);
          }}
        />

        {/* Desktop table */}
        <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden mb-6">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-5 py-3 w-8" />
                <th className="text-left text-xs font-bold text-gray-500 uppercase tracking-wider px-5 py-3">
                  Topic
                </th>
                {showImpact && (
                  <>
                    <th className={`text-center text-xs font-bold uppercase tracking-wider px-3 py-3 ${tc.text}`}>
                      Scale
                    </th>
                    <th className={`text-center text-xs font-bold uppercase tracking-wider px-3 py-3 ${tc.text}`}>
                      Scope
                    </th>
                    <th className={`text-center text-xs font-bold uppercase tracking-wider px-3 py-3 ${tc.text}`}>
                      Irremediability
                    </th>
                  </>
                )}
                {showFinancial && (
                  <>
                    <th className="text-center text-xs font-bold text-blue-600 uppercase tracking-wider px-3 py-3">
                      Strategic Risk
                    </th>
                    <th className="text-center text-xs font-bold text-blue-600 uppercase tracking-wider px-3 py-3">
                      EV Relevance
                    </th>
                  </>
                )}
                <th className="text-right text-xs font-bold text-gray-500 uppercase tracking-wider px-5 py-3 w-20" />
              </tr>
            </thead>
            <tbody>
              {topics.map((topic, i) => {
                const r = ratings.find((rt) => rt.activityId === topic.id);
                const empty = isTopicEmpty(r, track);
                return (
                  <tr key={topic.id} className={`border-b border-gray-100 last:border-0 ${empty ? "bg-amber-50/40" : ""}`}>
                    <td className="px-5 py-3.5">
                      <span className={`w-2 h-2 rounded-full inline-block ${SEGMENT_DOTS[topic.segment] || "bg-gray-300"}`} />
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-sm font-medium text-[#0F2F4A]">{topic.label}</span>
                      <span className="block text-[10px] text-gray-400 uppercase tracking-wider">{topic.segment}</span>
                    </td>
                    {showImpact && (
                      <>
                        <td className="text-center px-3 py-3.5"><ScoreBadge value={r?.impact?.scale} track="impact" /></td>
                        <td className="text-center px-3 py-3.5"><ScoreBadge value={r?.impact?.scope} track="impact" /></td>
                        <td className="text-center px-3 py-3.5"><ScoreBadge value={r?.impact?.irremediability} track="impact" /></td>
                      </>
                    )}
                    {showFinancial && (
                      <>
                        <td className="text-center px-3 py-3.5"><ScoreBadge value={r?.financial?.strategicRisk} track="financial" /></td>
                        <td className="text-center px-3 py-3.5"><ScoreBadge value={r?.financial?.enterpriseValue} track="financial" /></td>
                      </>
                    )}
                    <td className="text-right px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => onJumpToTopic(i)}
                        className="text-xs font-semibold text-[#0B8F72] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile accordion */}
        <div className="md:hidden space-y-3 mb-6">
          {topics.map((topic, i) => {
            const r = ratings.find((rt) => rt.activityId === topic.id);
            const empty = isTopicEmpty(r, track);
            const expanded = expandedTopic === topic.id;
            return (
              <div
                key={topic.id}
                className={`bg-white rounded-xl border border-gray-200 overflow-hidden ${empty ? "border-amber-300" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedTopic(expanded ? null : topic.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left cursor-pointer"
                >
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${SEGMENT_DOTS[topic.segment] || "bg-gray-300"}`} />
                  <span className="flex-1 text-sm font-medium text-[#0F2F4A] truncate">{topic.label}</span>
                  <svg
                    className={`w-4 h-4 text-gray-400 transition-transform ${expanded ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {expanded && (
                  <div className="px-4 pb-4 space-y-2 border-t border-gray-100 pt-3">
                    {showImpact && (
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#0B8F72]">Impact</span>
                        <ReviewRow label="Scale" value={r?.impact?.scale} />
                        <ReviewRow label="Scope" value={r?.impact?.scope} />
                        <ReviewRow label="Irremediability" value={r?.impact?.irremediability} />
                      </div>
                    )}
                    {showFinancial && (
                      <div className="space-y-1.5 mt-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-blue-600">Financial</span>
                        <ReviewRow label="Strategic Risk" value={r?.financial?.strategicRisk} />
                        <ReviewRow label="EV Relevance" value={r?.financial?.enterpriseValue} />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => onJumpToTopic(i)}
                      className="mt-2 text-xs font-semibold text-[#0B8F72] hover:underline cursor-pointer"
                    >
                      Edit this topic
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Submit */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          {submitError && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4">
              <p className="text-sm text-red-600">{submitError}</p>
            </div>
          )}
          <button
            type="button"
            onClick={onSubmit}
            disabled={submitting}
            className="w-full bg-[#0B8F72] text-white rounded-xl py-3.5 text-sm font-semibold hover:bg-[#0B8F72]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Submitting...
              </span>
            ) : (
              "Submit Assessment"
            )}
          </button>
          <p className="text-xs text-gray-400 text-center mt-2">
            You can only submit this survey once. Please review carefully.
          </p>
        </div>
      </div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: SurveyRatingScale | undefined }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-gray-600">{label}</span>
      {value !== undefined ? (
        <span className="text-xs font-semibold text-[#0F2F4A]">
          {value} &middot; {RATING_TILE_LABELS[value]}
        </span>
      ) : (
        <span className="text-xs text-gray-400 italic">Not rated</span>
      )}
    </div>
  );
}
