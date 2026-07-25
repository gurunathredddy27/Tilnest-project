"use client";

import { useEffect, useState, useCallback } from "react";
import type { SurveyRatingScale, SurveyActivityRating, SurveyBucket } from "@/lib/materiality";

type ActivityItem = {
  id: string;
  label: string;
  segment: string;
};

type SurveyData = {
  stakeholderGroupName: string;
  bucketTypes: string[];
  activities: ActivityItem[];
  used: boolean;
  submittedAt: string | null;
};

const RATING_LABELS: Record<number, string> = {
  1: "Very Low",
  2: "Low",
  3: "Medium",
  4: "High",
  5: "Very High",
};

function RatingSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: SurveyRatingScale;
  onChange: (v: SurveyRatingScale) => void;
}) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className="text-xs font-semibold text-[#0B8F72] bg-[#0B8F72]/10 px-2 py-0.5 rounded-full">
          {RATING_LABELS[value]}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-400 w-6 text-center">1</span>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value) as SurveyRatingScale)}
          className="flex-1 h-2 bg-gray-200 rounded-full appearance-none cursor-pointer accent-[#0B8F72]"
        />
        <span className="text-xs text-gray-400 w-6 text-center">5</span>
        <span className="text-sm font-bold text-[#0F2F4A] w-5 text-center">{value}</span>
      </div>
    </div>
  );
}

function ActivityCard({
  activity,
  bucketTypes,
  ratings,
  onRatingChange,
}: {
  activity: ActivityItem;
  bucketTypes: string[];
  ratings: SurveyActivityRating[];
  onRatingChange: (activityId: string, field: string, bucket: string, value: SurveyRatingScale) => void;
}) {
  const rating = ratings.find((r) => r.activityId === activity.id) || {
    activityId: activity.id,
    activityLabel: activity.label,
    segment: activity.segment as any,
  };
  const segColors: Record<string, string> = {
    UPSTREAM: "border-l-amber-400",
    OPERATIONS: "border-l-blue-400",
    DOWNSTREAM: "border-l-emerald-400",
  };

  return (
    <div className={`bg-white border border-gray-200 rounded-xl p-5 shadow-sm border-l-4 ${segColors[activity.segment] || "border-l-gray-300"}`}>
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[#0F2F4A]">{activity.label}</h3>
        <span className="text-xs text-gray-500 uppercase tracking-wider">{activity.segment}</span>
      </div>

      <div className="space-y-2">
        {bucketTypes.includes("impact") && (
          <div className="bg-gray-50 rounded-lg p-4 mb-3">
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">Impact Assessment</p>
            <RatingSlider
              label="Scale"
              value={(rating as any).impact?.scale ?? 3}
              onChange={(v) => onRatingChange(activity.id, "scale", "impact", v)}
            />
            <RatingSlider
              label="Scope"
              value={(rating as any).impact?.scope ?? 3}
              onChange={(v) => onRatingChange(activity.id, "scope", "impact", v)}
            />
            <RatingSlider
              label="Irremediability"
              value={(rating as any).impact?.irremediability ?? 3}
              onChange={(v) => onRatingChange(activity.id, "irremediability", "impact", v)}
            />
          </div>
        )}

        {bucketTypes.includes("financial") && (
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">Financial Assessment</p>
            <RatingSlider
              label="Strategic Risk"
              value={(rating as any).financial?.strategicRisk ?? 3}
              onChange={(v) => onRatingChange(activity.id, "strategicRisk", "financial", v)}
            />
            <RatingSlider
              label="Enterprise Value"
              value={(rating as any).financial?.enterpriseValue ?? 3}
              onChange={(v) => onRatingChange(activity.id, "enterpriseValue", "financial", v)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function SurveyPage({ token }: { token: string }) {
  const [survey, setSurvey] = useState<SurveyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ratings, setRatings] = useState<SurveyActivityRating[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    fetch(`/api/survey/${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          setError(data.message || "Failed to load survey");
          return;
        }
        setSurvey(data);
        setSubmitted(data.used);
        setRatings(
          data.activities.map((a: ActivityItem) => ({
            activityId: a.id,
            activityLabel: a.label,
            segment: a.segment,
          }))
        );
      })
      .catch(() => setError("Failed to load survey"))
      .finally(() => setLoading(false));
  }, [token]);

  const handleRatingChange = useCallback(
    (activityId: string, field: string, bucket: string, value: SurveyRatingScale) => {
      setRatings((prev) =>
        prev.map((r) => {
          if (r.activityId !== activityId) return r;
          if (bucket === "impact") {
            return {
              ...r,
              impact: {
                scale: r.impact?.scale ?? 3,
                scope: r.impact?.scope ?? 3,
                irremediability: r.impact?.irremediability ?? 3,
                [field]: value,
              },
            };
          }
          return {
            ...r,
            financial: {
              strategicRisk: r.financial?.strategicRisk ?? 3,
              enterpriseValue: r.financial?.enterpriseValue ?? 3,
              [field]: value,
            },
          };
        })
      );
    },
    []
  );

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch(`/api/survey/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ratings }),
      });
      const data = await res.json();
      if (!data.success) {
        setSubmitError(data.message || "Submission failed");
        return;
      }
      setSubmitted(true);
    } catch {
      setSubmitError("Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }, [token, ratings]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f6f8] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#0B8F72] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading survey...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#f5f6f8] flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-800 mb-2">Survey Unavailable</h2>
          <p className="text-sm text-gray-500">{error}</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#f5f6f8] flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-800 mb-2">Thank You!</h2>
          <p className="text-sm text-gray-500 mb-1">
            Your responses have been recorded.
          </p>
          <p className="text-xs text-gray-400">
            {survey?.stakeholderGroupName && `Submitted on behalf of ${survey.stakeholderGroupName}`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8]">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#0B8F72]/10 flex items-center justify-center">
              <svg className="w-4 h-4 text-[#0B8F72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#0F2F4A]">Materiality Assessment Survey</h1>
              <p className="text-xs text-gray-500">
                {survey?.stakeholderGroupName && `${survey.stakeholderGroupName} — `}
                Rate each topic on a scale of 1 (Very Low) to 5 (Very High)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Survey Form */}
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {survey?.activities.map((activity) => (
          <ActivityCard
            key={activity.id}
            activity={activity}
            bucketTypes={survey.bucketTypes}
            ratings={ratings}
            onRatingChange={handleRatingChange}
          />
        ))}

        {/* Submit */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          {submitError && (
            <p className="text-sm text-red-500 mb-3">{submitError}</p>
          )}
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full bg-[#0B8F72] text-white rounded-lg py-3 text-sm font-medium hover:bg-[#0B8F72]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? "Submitting..." : "Submit Responses"}
          </button>
          <p className="text-xs text-gray-400 mt-2 text-center">
            You can only submit this survey once
          </p>
        </div>
      </div>
    </div>
  );
}
