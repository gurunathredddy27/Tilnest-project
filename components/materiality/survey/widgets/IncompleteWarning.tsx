"use client";

import type { SurveyActivityRating, SurveyTrack } from "@/lib/materiality";
import { isTopicEmpty } from "@/lib/materiality/survey-state";

export default function IncompleteWarning({
  topics,
  ratings,
  track,
  onJumpTo,
}: {
  topics: { id: string; label: string }[];
  ratings: SurveyActivityRating[];
  track: SurveyTrack;
  onJumpTo: (index: number) => void;
}) {
  const incompleteTopics = topics
    .map((t, i) => ({ ...t, index: i }))
    .filter((t) => {
      const rating = ratings.find((r) => r.activityId === t.id);
      return isTopicEmpty(rating, track);
    });

  if (incompleteTopics.length === 0) return null;

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 mb-6">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          <svg className="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <div>
          <p className="text-sm font-semibold text-amber-800 mb-1">
            {incompleteTopics.length} topic{incompleteTopics.length !== 1 ? "s" : ""} incomplete
          </p>
          <p className="text-xs text-amber-700 mb-2">
            You can still submit, but your response for these topics will not include any ratings:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {incompleteTopics.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onJumpTo(t.index)}
                className="text-xs font-medium text-amber-800 underline underline-offset-2 hover:text-amber-900 cursor-pointer"
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
