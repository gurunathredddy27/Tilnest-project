import type { SurveyScreen, SurveyTrack, SurveyActivityRating, SurveyRatingScale } from "./types";

export type SurveyState = {
  screen: SurveyScreen;
  track: SurveyTrack | null;
  currentTopicIndex: number;
  ratings: SurveyActivityRating[];
};

type Action =
  | { type: "SET_SCREEN"; screen: SurveyScreen }
  | { type: "SET_TRACK"; track: SurveyTrack }
  | { type: "GO_TOPIC"; index: number }
  | { type: "NEXT_TOPIC"; totalTopics: number }
  | { type: "PREV_TOPIC" }
  | { type: "SET_RATING"; activityId: string; field: string; bucket: string; value: SurveyRatingScale }
  | { type: "HYDRATE"; state: SurveyState };

export function surveyReducer(state: SurveyState, action: Action): SurveyState {
  switch (action.type) {
    case "SET_SCREEN":
      return { ...state, screen: action.screen };

    case "SET_TRACK":
      return { ...state, track: action.track, screen: "assessment", currentTopicIndex: 0 };

    case "GO_TOPIC":
      return { ...state, currentTopicIndex: action.index, screen: "assessment" };

    case "NEXT_TOPIC": {
      const next = state.currentTopicIndex + 1;
      if (next >= action.totalTopics) {
        return { ...state, screen: "review" };
      }
      return { ...state, currentTopicIndex: next };
    }

    case "PREV_TOPIC": {
      const prev = Math.max(0, state.currentTopicIndex - 1);
      return { ...state, currentTopicIndex: prev };
    }

    case "SET_RATING": {
      const { activityId, field, bucket, value } = action;
      return {
        ...state,
        ratings: state.ratings.map((r) => {
          if (r.activityId !== activityId) return r;
          if (bucket === "impact") {
            return {
              ...r,
              impact: {
                ...r.impact,
                [field]: value,
              },
            } as SurveyActivityRating;
          }
          return {
            ...r,
            financial: {
              ...r.financial,
              [field]: value,
            },
          } as SurveyActivityRating;
        }),
      };
    }

    case "HYDRATE":
      return action.state;

    default:
      return state;
  }
}

export function isTopicComplete(
  rating: SurveyActivityRating | undefined,
  track: SurveyTrack | null
): boolean {
  if (!rating) return false;
  if (track === "impact" || track === "combined") {
    if (!rating.impact) return false;
    if (!rating.impact.scale || !rating.impact.scope || !rating.impact.irremediability) return false;
  }
  if (track === "financial" || track === "combined") {
    if (!rating.financial) return false;
    if (!rating.financial.strategicRisk || !rating.financial.enterpriseValue) return false;
  }
  return true;
}

export function isTopicEmpty(
  rating: SurveyActivityRating | undefined,
  track: SurveyTrack | null
): boolean {
  if (!rating) return true;
  if (track === "impact" || track === "combined") {
    if (!rating.impact) return true;
  }
  if (track === "financial" || track === "combined") {
    if (!rating.financial) return true;
  }
  return false;
}

const STORAGE_KEY_PREFIX = "tilnest_survey_";

export function saveSurveyState(token: string, state: SurveyState) {
  try {
    if (typeof window === "undefined") return;
    const key = `${STORAGE_KEY_PREFIX}${token}`;
    const serializable = {
      screen: state.screen,
      track: state.track,
      currentTopicIndex: state.currentTopicIndex,
      ratings: state.ratings,
    };
    window.localStorage.setItem(key, JSON.stringify(serializable));
  } catch {
    // localStorage may be full or disabled
  }
}

export function loadSurveyState(token: string): SurveyState | null {
  try {
    if (typeof window === "undefined") return null;
    const key = `${STORAGE_KEY_PREFIX}${token}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.screen === "string" && Array.isArray(parsed.ratings)) {
      return parsed as SurveyState;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearSurveyState(token: string) {
  try {
    if (typeof window === "undefined") return;
    const key = `${STORAGE_KEY_PREFIX}${token}`;
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function createInitialRatings(
  activities: { id: string; label: string; segment: string }[]
): SurveyActivityRating[] {
  return activities.map((a) => ({
    activityId: a.id,
    activityLabel: a.label,
    segment: a.segment as any,
  }));
}
