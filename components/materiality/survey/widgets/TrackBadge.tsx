"use client";

import type { SurveyTrack } from "@/lib/materiality";
import { TRACK_COLORS } from "@/lib/materiality";

const TRACK_LABELS: Record<SurveyTrack, string> = {
  impact: "Impact",
  financial: "Financial",
  combined: "Combined",
};

export default function TrackBadge({ track, size = "sm" }: { track: SurveyTrack; size?: "sm" | "md" }) {
  const tc = TRACK_COLORS[track];
  const label = TRACK_LABELS[track];

  return (
    <span
      className={`
        inline-flex items-center font-semibold uppercase tracking-wider rounded-full
        ${tc.badge}
        ${size === "sm" ? "text-[10px] px-2 py-0.5" : "text-xs px-3 py-1"}
      `}
    >
      {label}
    </span>
  );
}
