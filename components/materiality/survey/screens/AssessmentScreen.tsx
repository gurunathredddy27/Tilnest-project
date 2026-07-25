"use client";

import { useMemo } from "react";
import type { SurveyTrack, SurveyActivityRating, SurveyRatingScale } from "@/lib/materiality";
import { TRACK_COLORS } from "@/lib/materiality";
import { isTopicComplete } from "@/lib/materiality/survey-state";
import TopicSidebar from "../widgets/TopicSidebar";
import RatingTile from "../widgets/RatingTile";
import TrackBadge from "../widgets/TrackBadge";
import InfoTooltip from "../widgets/InfoTooltip";

type ActivityItem = { id: string; label: string; segment: string };

type AssessmentScreenProps = {
  topics: ActivityItem[];
  ratings: SurveyActivityRating[];
  track: SurveyTrack;
  currentIndex: number;
  onRatingChange: (activityId: string, field: string, bucket: string, value: SurveyRatingScale) => void;
  onNext: () => void;
  onPrev: () => void;
  onGoTopic: (index: number) => void;
  onGoReview: () => void;
};

const SEGMENT_LABELS: Record<string, string> = {
  UPSTREAM: "Upstream",
  OPERATIONS: "Operations",
  DOWNSTREAM: "Downstream",
};

const DIMENSION_QUESTIONS: Record<string, string> = {
  scale: "How severe is the negative impact on the environment or people?",
  scope: "How widespread is the impact across population, geography, or value chain?",
  irremediability: "To what extent can this impact be prevented, reversed, or remediated?",
  strategicRisk: "Could this topic create material financial risk through regulation, markets, or reputation?",
  enterpriseValue: "How relevant is this topic to the company's long-term enterprise value?",
};

const TRACK_TINT: Record<SurveyTrack, string> = {
  impact: "bg-[#0B8F72]/[0.04] border-[#0B8F72]/10",
  financial: "bg-blue-50/50 border-blue-600/10",
  combined: "bg-[#0F2F4A]/[0.03] border-[#0F2F4A]/10",
};

export default function AssessmentScreen({
  topics,
  ratings,
  track,
  currentIndex,
  onRatingChange,
  onNext,
  onPrev,
  onGoTopic,
  onGoReview,
}: AssessmentScreenProps) {
  const tc = TRACK_COLORS[track];
  const topic = topics[currentIndex];
  const rating = ratings.find((r) => r.activityId === topic?.id);
  const currentComplete = isTopicComplete(rating, track);

  const completedCount = useMemo(
    () => topics.filter((t) => isTopicComplete(ratings.find((r) => r.activityId === t.id), track)).length,
    [topics, ratings, track]
  );

  const showImpact = track === "impact" || track === "combined";
  const showFinancial = track === "financial" || track === "combined";

  if (!topic) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Top bar ── */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TrackBadge track={track} size="md" />
            <span className="text-xs text-gray-400 hidden sm:inline">
              {completedCount} of {topics.length} topics completed
            </span>
          </div>
          <button
            type="button"
            onClick={onGoReview}
            className="text-xs font-semibold text-gray-400 hover:text-[#0B8F72] transition-colors cursor-pointer"
          >
            Skip to Review
          </button>
        </div>
      </div>

      {/* ── Two-column layout ── */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8">
        <div className="flex gap-8">

          {/* ── Left sidebar ── */}
          <aside className="hidden lg:block w-60 flex-shrink-0">
            <div className="sticky top-24">
              <TopicSidebar
                topics={topics}
                ratings={ratings}
                track={track}
                currentIndex={currentIndex}
                onSelect={onGoTopic}
              />
            </div>
          </aside>

          {/* ── Right evaluation panel ── */}
          <main className="flex-1 min-w-0 pb-24">
            {/* Topic header card */}
            <div className={`rounded-2xl border p-6 sm:p-8 mb-6 ${TRACK_TINT[track]}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 mb-3">
                    <TrackBadge track={track} />
                    <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
                      {SEGMENT_LABELS[topic.segment] || topic.segment}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2F4A] leading-tight">
                    {topic.label}
                  </h1>
                </div>
                <span className="flex-shrink-0 text-xs font-bold text-gray-400 bg-white/80 rounded-lg px-3 py-1.5 border border-gray-200/60">
                  {currentIndex + 1} / {topics.length}
                </span>
              </div>
            </div>

            {/* ── Impact section ── */}
            {showImpact && (
              <section className="mb-8">
                <div className="flex items-center gap-2.5 mb-6">
                  <TrackBadge track="impact" />
                  <span className="text-xs text-gray-400 font-medium">Rate each impact dimension</span>
                </div>

                <div className="space-y-8">
                  <DimensionBlock
                    title="Scale"
                    question={DIMENSION_QUESTIONS.scale}
                    tooltipText="The magnitude of the negative impact on the environment or people (e.g., how much harm is caused)."
                    value={rating?.impact?.scale}
                    track="impact"
                    activityId={topic.id}
                    field="scale"
                    onChange={onRatingChange}
                  />
                  <DimensionBlock
                    title="Scope"
                    question={DIMENSION_QUESTIONS.scope}
                    tooltipText="The extent of the impact across population, geography, or value chain (e.g., how many people or areas are affected)."
                    value={rating?.impact?.scope}
                    track="impact"
                    activityId={topic.id}
                    field="scope"
                    onChange={onRatingChange}
                  />
                  <DimensionBlock
                    title="Irremediability"
                    question={DIMENSION_QUESTIONS.irremediability}
                    tooltipText="The extent to which the impact can or cannot be prevented, reversed, or remediated (e.g., biodiversity loss vs. air pollution)."
                    value={rating?.impact?.irremediability}
                    track="impact"
                    activityId={topic.id}
                    field="irremediability"
                    onChange={onRatingChange}
                  />
                </div>
              </section>
            )}

            {/* ── Combined divider ── */}
            {track === "combined" && (
              <div className="flex items-center gap-4 my-8">
                <div className="flex-1 border-t border-dashed border-gray-300" />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">
                  Financial Perspective
                </span>
                <div className="flex-1 border-t border-dashed border-gray-300" />
              </div>
            )}

            {/* ── Financial section ── */}
            {showFinancial && (
              <section className="mb-8">
                <div className="flex items-center gap-2.5 mb-6">
                  <TrackBadge track="financial" />
                  <span className="text-xs text-gray-400 font-medium">Rate each financial dimension</span>
                </div>

                <div className="space-y-8">
                  <DimensionBlock
                    title="Strategic Risk"
                    question={DIMENSION_QUESTIONS.strategicRisk}
                    tooltipText="The potential for this topic to create material financial risk through regulatory changes, market shifts, or reputational impact."
                    value={rating?.financial?.strategicRisk}
                    track="financial"
                    activityId={topic.id}
                    field="strategicRisk"
                    onChange={onRatingChange}
                  />
                  <DimensionBlock
                    title="Enterprise Value Relevance"
                    question={DIMENSION_QUESTIONS.enterpriseValue}
                    tooltipText="The relevance of this topic to the company's enterprise value, including impact on cost of capital, license to operate, or long-term valuation."
                    value={rating?.financial?.enterpriseValue}
                    track="financial"
                    activityId={topic.id}
                    field="enterpriseValue"
                    onChange={onRatingChange}
                  />
                </div>
              </section>
            )}
          </main>
        </div>
      </div>

      {/* ── Sticky bottom navigation ── */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-30">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          {/* Previous */}
          <button
            type="button"
            onClick={onPrev}
            disabled={currentIndex === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-500 hover:text-[#0F2F4A] hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent cursor-pointer transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Previous
          </button>

          {/* Progress dots */}
          <div className="hidden sm:flex items-center gap-1.5">
            {topics.map((_, i) => {
              const done = isTopicComplete(ratings.find((r) => r.activityId === topics[i].id), track);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onGoTopic(i)}
                  className={`rounded-full transition-all duration-200 cursor-pointer ${
                    i === currentIndex
                      ? `w-6 h-2 ${tc.bg}`
                      : done
                        ? `w-2 h-2 ${tc.bg} opacity-40`
                        : "w-2 h-2 bg-gray-300 hover:bg-gray-400"
                  }`}
                  aria-label={`Go to topic ${i + 1}`}
                />
              );
            })}
          </div>

          {/* Mobile dot count */}
          <span className="sm:hidden text-xs font-semibold text-gray-400">
            {currentIndex + 1} / {topics.length}
          </span>

          {/* Next */}
          <button
            type="button"
            onClick={onNext}
            disabled={!currentComplete}
            className={`
              flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold
              transition-all duration-200 cursor-pointer
              ${currentComplete ? `${tc.bg} text-white hover:opacity-90 shadow-sm` : "bg-gray-100 text-gray-400 cursor-not-allowed"}
            `}
          >
            {currentIndex === topics.length - 1 ? "Review" : "Next Topic"}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────── Dimension Block ───────────────────── */

function DimensionBlock({
  title,
  question,
  tooltipText,
  value,
  track,
  activityId,
  field,
  onChange,
}: {
  title: string;
  question: string;
  tooltipText: string;
  value: SurveyRatingScale | undefined;
  track: "impact" | "financial";
  activityId: string;
  field: string;
  onChange: (activityId: string, field: string, bucket: string, value: SurveyRatingScale) => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6">
      {/* Title row */}
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-xs font-bold uppercase tracking-widest text-gray-400">{title}</span>
        <InfoTooltip text={tooltipText} />
      </div>

      {/* Question */}
      <p className="text-sm text-gray-500 mb-5">{question}</p>

      {/* Rating cards */}
      <div className="grid grid-cols-5 gap-2 sm:gap-3">
        {[1, 2, 3, 4, 5].map((v) => (
          <RatingTile
            key={v}
            value={v as SurveyRatingScale}
            selected={value === v}
            track={track}
            onSelect={(val) => onChange(activityId, field, track, val)}
          />
        ))}
      </div>
    </div>
  );
}
