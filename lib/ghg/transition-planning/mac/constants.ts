import type { MACCategory } from "./types";

export const MAC_THRESHOLDS = {
  LOW_COST_MAX: 50,
} as const;

export const MAC_CATEGORY_LABELS: Record<MACCategory, string> = {
  PROFITABLE: "Profitable (Negative Cost)",
  LOW_COST: "Low Cost (<$50/tCO₂e)",
  HIGH_COST: "High Cost (>$50/tCO₂e)",
};

export const MAC_CATEGORY_COLORS: Record<MACCategory, { fill: string; stroke: string }> = {
  PROFITABLE: { fill: "#0B8F72", stroke: "#059669" },
  LOW_COST: { fill: "#3B82F6", stroke: "#2563EB" },
  HIGH_COST: { fill: "#EF4444", stroke: "#DC2626" },
};
