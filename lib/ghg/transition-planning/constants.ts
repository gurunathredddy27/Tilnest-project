import type { ActionType, ProjectionYear } from "./types";

export const DEFAULT_ANNUAL_GROWTH_RATE = 0.03;
export const DEFAULT_UTILITY_RATE = 0.25;
export const PROJECTION_YEARS: ProjectionYear[] = [2030, 2040, 2050];

export const SBTI_1_5C_TARGETS: Record<number, number> = {
  2030: 0.425,
  2040: 0.69,
  2050: 1.0,
};

export const ACTION_TYPE_LABELS: Record<ActionType, string> = {
  ENERGY: "Energy",
  TRAVEL: "Travel",
  WASTE: "Waste",
  PROCESS: "Process",
  TRANSPORT: "Transport",
  OTHER: "Other",
};

export const ACTION_TYPE_COLORS: Record<ActionType, { bg: string; text: string }> = {
  ENERGY: { bg: "bg-green-100", text: "text-green-700" },
  TRAVEL: { bg: "bg-blue-100", text: "text-blue-700" },
  WASTE: { bg: "bg-amber-100", text: "text-amber-700" },
  PROCESS: { bg: "bg-purple-100", text: "text-purple-700" },
  TRANSPORT: { bg: "bg-red-100", text: "text-red-700" },
  OTHER: { bg: "bg-gray-100", text: "text-gray-700" },
};

export const STATUS_LABELS: Record<string, string> = {
  PLANNED: "Planned",
  ACTIVE: "Active",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PLANNED: { bg: "bg-blue-100", text: "text-blue-700" },
  ACTIVE: { bg: "bg-green-100", text: "text-green-700" },
  COMPLETED: { bg: "bg-gray-100", text: "text-gray-600" },
  CANCELLED: { bg: "bg-red-100", text: "text-red-600" },
};
