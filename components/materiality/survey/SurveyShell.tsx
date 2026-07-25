"use client";

import { useReducer, useEffect, useState, useCallback } from "react";
import type { MaterialityApproach, SurveyRatingScale } from "@/lib/materiality";
import {
  surveyReducer,
  createInitialRatings,
  saveSurveyState,
  loadSurveyState,
  clearSurveyState,
} from "@/lib/materiality/survey-state";
import type { SurveyState } from "@/lib/materiality/survey-state";
import WelcomeScreen from "./screens/WelcomeScreen";
import AssessmentScreen from "./screens/AssessmentScreen";
import ReviewScreen from "./screens/ReviewScreen";
import SuccessScreen from "./screens/SuccessScreen";

type ActivityItem = { id: string; label: string; segment: string };

type SurveyData = {
  stakeholderGroupName: string;
  bucketTypes: string[];
  activities: ActivityItem[];
  used: boolean;
  submittedAt: string | null;
  approach: MaterialityApproach | null;
  company: string | null;
  financialYear: string | null;
};

export default function SurveyShell({ token }: { token: string }) {
  const [survey, setSurvey] = useState<SurveyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [hydrated, setHydrated] = useState(false);

  const [state, dispatch] = useReducer(surveyReducer, null, (): SurveyState => ({
    screen: "welcome",
    track: null,
    currentTopicIndex: 0,
    ratings: [],
  }));

  /* ── Fetch survey data ── */
  useEffect(() => {
    fetch(`/api/survey/${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          setError(data.message || "Failed to load survey");
          return;
        }
        setSurvey(data);
        if (data.used) {
          setSurvey((prev) => (prev ? { ...prev, used: true } : prev));
        }
      })
      .catch(() => setError("Failed to load survey"))
      .finally(() => setLoading(false));
  }, [token]);

  /* ── Hydrate from localStorage ── */
  useEffect(() => {
    if (!survey || survey.used) {
      setHydrated(true);
      return;
    }
    const saved = loadSurveyState(token);
    if (saved && saved.ratings.length === survey.activities.length) {
      dispatch({ type: "HYDRATE", state: saved });
    } else {
      dispatch({
        type: "HYDRATE",
        state: {
          screen: "welcome",
          track: null,
          currentTopicIndex: 0,
          ratings: createInitialRatings(survey.activities),
        },
      });
    }
    setHydrated(true);
  }, [survey, token]);

  /* ── Persist to localStorage ── */
  useEffect(() => {
    if (hydrated && survey && !survey.used) {
      saveSurveyState(token, state);
    }
  }, [state, hydrated, survey, token]);

  /* ── Handlers ── */
  const handleStart = useCallback(
    (track: "impact" | "financial" | "combined") => {
      dispatch({ type: "SET_TRACK", track });
    },
    []
  );

  const handleRatingChange = useCallback(
    (activityId: string, field: string, bucket: string, value: SurveyRatingScale) => {
      dispatch({ type: "SET_RATING", activityId, field, bucket, value });
    },
    []
  );

  const handleNext = useCallback(() => {
    dispatch({ type: "NEXT_TOPIC", totalTopics: survey?.activities.length ?? 0 });
  }, [survey]);

  const handlePrev = useCallback(() => {
    dispatch({ type: "PREV_TOPIC" });
  }, []);

  const handleGoTopic = useCallback((index: number) => {
    dispatch({ type: "GO_TOPIC", index });
  }, []);

  const handleGoReview = useCallback(() => {
    dispatch({ type: "SET_SCREEN", screen: "review" });
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!survey) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch(`/api/survey/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ratings: state.ratings }),
      });
      const data = await res.json();
      if (!data.success) {
        setSubmitError(data.message || "Submission failed");
        setSubmitting(false);
        return;
      }
      clearSurveyState(token);
      dispatch({ type: "SET_SCREEN", screen: "success" });
    } catch {
      setSubmitError("Failed to submit. Please try again.");
      setSubmitting(false);
    }
  }, [survey, token, state.ratings]);

  /* ── Loading ── */
  if (loading || !hydrated) {
    return (
      <div className="min-h-screen bg-[#f5f6f8] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#0B8F72] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading survey...</p>
        </div>
      </div>
    );
  }

  /* ── Error ── */
  if (error) {
    return (
      <div className="min-h-screen bg-[#f5f6f8] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 max-w-md w-full text-center">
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

  /* ── Already submitted ── */
  if (survey?.used && state.screen !== "success") {
    return (
      <SuccessScreen
        track="combined"
        topicCount={survey?.activities.length ?? 0}
        companyName={survey?.company || survey?.stakeholderGroupName || "the organisation"}
        submittedAt={survey?.submittedAt || new Date().toISOString()}
      />
    );
  }

  /* ── Screens ── */
  if (state.screen === "welcome" || !state.track) {
    return (
      <WelcomeScreen
        companyName={survey?.company || "Materiality Assessment"}
        financialYear={survey?.financialYear || new Date().getFullYear().toString()}
        stakeholderGroupName={survey?.stakeholderGroupName || ""}
        approach={survey?.approach ?? null}
        bucketTypes={survey?.bucketTypes ?? []}
        onStart={handleStart}
      />
    );
  }

  if (state.screen === "assessment") {
    return (
      <AssessmentScreen
        topics={survey?.activities ?? []}
        ratings={state.ratings}
        track={state.track}
        currentIndex={state.currentTopicIndex}
        onRatingChange={handleRatingChange}
        onNext={handleNext}
        onPrev={handlePrev}
        onGoTopic={handleGoTopic}
        onGoReview={handleGoReview}
      />
    );
  }

  if (state.screen === "review") {
    return (
      <ReviewScreen
        topics={survey?.activities ?? []}
        ratings={state.ratings}
        track={state.track}
        onJumpToTopic={handleGoTopic}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitError={submitError}
      />
    );
  }

  if (state.screen === "success") {
    return (
      <SuccessScreen
        track={state.track}
        topicCount={survey?.activities.length ?? 0}
        companyName={survey?.company || survey?.stakeholderGroupName || "the organisation"}
        submittedAt={new Date().toISOString()}
      />
    );
  }

  return null;
}
