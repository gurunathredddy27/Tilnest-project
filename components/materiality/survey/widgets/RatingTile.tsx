"use client";

import type { SurveyRatingScale } from "@/lib/materiality";
import { RATING_TILE_LABELS } from "@/lib/materiality";

type RatingTileProps = {
  value: SurveyRatingScale;
  selected: boolean;
  track: "impact" | "financial";
  onSelect: (v: SurveyRatingScale) => void;
  disabled?: boolean;
};

const TRACK_THEME = {
  impact: {
    selected: "bg-[#0B8F72] border-[#0B8F72] text-white shadow-md shadow-[#0B8F72]/20",
    hover: "hover:border-[#0B8F72]/40 hover:bg-[#0B8F72]/[0.03]",
  },
  financial: {
    selected: "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-600/20",
    hover: "hover:border-blue-600/40 hover:bg-blue-600/[0.03]",
  },
} as const;

export default function RatingTile({ value, selected, track, onSelect, disabled }: RatingTileProps) {
  const label = RATING_TILE_LABELS[value];
  const theme = TRACK_THEME[track];

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(value)}
      className={`
        relative flex flex-col items-center justify-center
        w-full py-4 px-2 rounded-xl border
        transition-all duration-150 ease-out cursor-pointer
        disabled:opacity-40 disabled:cursor-not-allowed
        ${selected ? theme.selected : `bg-white border-gray-200 text-gray-500 ${theme.hover}`}
      `}
    >
      <span className={`text-2xl font-bold leading-none mb-1.5 ${selected ? "text-white" : "text-[#0F2F4A]"}`}>
        {value}
      </span>
      <span className={`text-[10px] font-semibold uppercase tracking-wider leading-tight ${selected ? "text-white/80" : "text-gray-400"}`}>
        {label}
      </span>
    </button>
  );
}
