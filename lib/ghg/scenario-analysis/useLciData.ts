"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { HazardDef, TransitionRiskDef, OpportunityDef } from "@/lib/ghg/scenario-analysis/types";
import {
  HAZARD_TYPES,
  TRANSITION_RISK_LIBRARY,
  OPPORTUNITY_LIBRARY,
  FRAMEWORK_TAG_MAP,
  PHYSICAL_RISK_FRAMEWORK_TAGS,
  HAZARD_CATEGORY_MAP,
  EXEC_SUMMARY_SCENARIO_MATRIX,
  EXEC_SUMMARY_DEFAULT_ASSUMPTIONS,
} from "@/lib/ghg/scenario-analysis/constants";

type LciState<T> = { data: T; loading: boolean; source: "db" | "constants" };

// Cache across components to avoid redundant fetches
const cache: Record<string, any> = {};

function useLciFetch<T>(key: string, url: string, fallback: T): LciState<T> {
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;

  const [state, setState] = useState<LciState<T>>(() => {
    if (cache[key]) return { data: cache[key] as T, loading: false, source: "db" as const };
    return { data: fallback, loading: true, source: "constants" as const };
  });

  useEffect(() => {
    if (state.source === "db" && !state.loading) return;
    if (cache[key]) {
      setState((prev) => {
        if (prev.source === "db" && !prev.loading) return prev;
        return { data: cache[key] as T, loading: false, source: "db" };
      });
      return;
    }
    let cancelled = false;
    fetch(url)
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        if (json.success && json.data && json.data.length > 0) {
          cache[key] = json.data;
          setState({ data: json.data, loading: false, source: "db" });
        } else {
          setState({ data: fallbackRef.current, loading: false, source: "constants" });
        }
      })
      .catch(() => {
        if (!cancelled) setState({ data: fallbackRef.current, loading: false, source: "constants" });
      });
    return () => { cancelled = true; };
  }, [key, url]);

  return state;
}

// ── Hazard Types ──
export function useHazardTypes(): LciState<HazardDef[]> {
  return useLciFetch<HazardDef[]>(
    "hazard_types",
    "/api/lci/reference-data?category=hazard_type",
    HAZARD_TYPES
  );
}

// ── Hazard Category Map ──
export function useHazardCategoryMap(): LciState<Record<string, string>> {
  const state = useLciFetch<any[]>(
    "hazard_category",
    "/api/lci/reference-data?category=hazard_category",
    []
  );
  const map = state.source === "db"
    ? Object.fromEntries(state.data.map((d: any) => [d.key, d.category]))
    : HAZARD_CATEGORY_MAP;
  return { data: map, loading: state.loading, source: state.source };
}

// ── Framework Tags (Transition) ──
export function useFrameworkTagMap(): LciState<Record<string, string[]>> {
  const state = useLciFetch<any[]>(
    "fw_tags_transition",
    "/api/lci/framework-tags?type=transition",
    []
  );
  const map = state.source === "db"
    ? Object.fromEntries(state.data.map((d: any) => [d.riskId, d.tags]))
    : FRAMEWORK_TAG_MAP;
  return { data: map, loading: state.loading, source: state.source };
}

// ── Framework Tags (Physical) ──
export function usePhysicalFrameworkTags(): LciState<Record<string, string[]>> {
  const state = useLciFetch<any[]>(
    "fw_tags_physical",
    "/api/lci/framework-tags?type=physical",
    []
  );
  const map = state.source === "db"
    ? Object.fromEntries(state.data.map((d: any) => [d.hazardId, d.tags]))
    : PHYSICAL_RISK_FRAMEWORK_TAGS;
  return { data: map, loading: state.loading, source: state.source };
}

// ── Risk Library ──
export function useRiskLibrary(): LciState<TransitionRiskDef[]> {
  return useLciFetch<TransitionRiskDef[]>(
    "risk_library",
    "/api/lci/risk-library",
    TRANSITION_RISK_LIBRARY
  );
}

// ── Opportunity Library ──
export function useOpportunityLibrary(): LciState<OpportunityDef[]> {
  return useLciFetch<OpportunityDef[]>(
    "opp_library",
    "/api/lci/opportunity-library",
    OPPORTUNITY_LIBRARY
  );
}

// ── Scenario Matrix ──
export function useScenarioMatrix(): LciState<any[]> {
  return useLciFetch<any[]>(
    "scenario_matrix",
    "/api/lci/reference-data?category=scenario_matrix",
    EXEC_SUMMARY_SCENARIO_MATRIX
  );
}

// ── Default Assumptions ──
export function useDefaultAssumptions(): LciState<any[]> {
  return useLciFetch<any[]>(
    "default_assumptions",
    "/api/lci/reference-data?category=default_assumption",
    EXEC_SUMMARY_DEFAULT_ASSUMPTIONS
  );
}
