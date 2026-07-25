"use client";

import type { SurveyTrack, SurveyActivityRating } from "@/lib/materiality";
import { TRACK_COLORS } from "@/lib/materiality";
import { isTopicComplete } from "@/lib/materiality/survey-state";

type TopicSidebarProps = {
  topics: { id: string; label: string; segment: string }[];
  ratings: SurveyActivityRating[];
  track: SurveyTrack;
  currentIndex: number;
  onSelect: (index: number) => void;
};

export default function TopicSidebar({ topics, ratings, track, currentIndex, onSelect }: TopicSidebarProps) {
  const tc = TRACK_COLORS[track];
  const completedCount = topics.filter((t) => {
    const r = ratings.find((rt) => rt.activityId === t.id);
    return isTopicComplete(r, track);
  }).length;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4 px-1">
        <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Topics</span>
        <span className="text-[11px] font-semibold text-gray-500">
          {completedCount}/{topics.length} Completed
        </span>
      </div>

      {/* Topic list */}
      <nav className="space-y-1">
        {topics.map((topic, i) => {
          const rating = ratings.find((r) => r.activityId === topic.id);
          const complete = isTopicComplete(rating, track);
          const active = i === currentIndex;

          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => onSelect(i)}
              className={`
                w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left
                transition-all duration-150 cursor-pointer
                ${active ? `${tc.bg} text-white shadow-sm` : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50"}
              `}
            >
              {/* Completion indicator */}
              <span
                className={`
                  flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center
                  text-[10px] font-bold transition-colors
                  ${active ? "bg-white/20 text-white" : complete ? "bg-[#0B8F72] text-white" : "bg-gray-100 text-gray-400"}
                `}
              >
                {complete ? (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>

              {/* Label */}
              <span
                className={`
                  text-[13px] truncate transition-colors
                  ${active ? "font-semibold" : complete ? "font-medium text-gray-700" : "text-gray-500"}
                `}
              >
                {topic.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
