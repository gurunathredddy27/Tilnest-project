"use client";

import { useMemo } from "react";
import { Zap, Car, Factory } from "lucide-react";
import { LineChart, Line, ResponsiveContainer } from "recharts";
import {
  TREND_LABELS,
  TREND_DESCRIPTIONS,
  TREND_COLORS,
  TREND_CURVES,
} from "@/lib/ghg/transition-planning/external-trends/constants";
import type { ExternalTrendConfig, ExternalTrendType } from "@/lib/ghg/transition-planning/external-trends/types";

type Props = {
  trends: ExternalTrendConfig[];
  onTrendChange: (trends: ExternalTrendConfig[]) => void;
  baselineYear: number;
};

const TREND_PLACEHOLDERS: Record<ExternalTrendType, string> = {
  GRID_DECARBONIZATION: "e.g. State Grid reaches 80% renewables by 2035",
  FLEET_EV_PENETRATION: "e.g. National ban on ICE vehicle sales by 2035",
  SUPPLY_CHAIN_MATURATION: "e.g. Top 50 suppliers adopt SBTi targets by 2030",
};

const TREND_ICONS: Record<ExternalTrendType, typeof Zap> = {
  GRID_DECARBONIZATION: Zap,
  FLEET_EV_PENETRATION: Car,
  SUPPLY_CHAIN_MATURATION: Factory,
};

function TrendSparkline({ trendType, baselineYear }: { trendType: ExternalTrendType; baselineYear: number }) {
  const data = useMemo(() => {
    const curve = TREND_CURVES[trendType];
    const points: { year: number; factor: number }[] = [];
    const maxYear = 2050;
    for (let y = baselineYear; y <= maxYear; y++) {
      let factor = 0;
      for (let i = 0; i < curve.length - 1; i++) {
        const a = curve[i];
        const b = curve[i + 1];
        if (y >= a.year && y <= b.year) {
          const t = (y - a.year) / (b.year - a.year);
          factor = a.factor + t * (b.factor - a.factor);
          break;
        }
      }
      if (y > curve[curve.length - 1].year) factor = curve[curve.length - 1].factor;
      points.push({ year: y, factor: Math.round(factor * 100) });
    }
    return points;
  }, [trendType, baselineYear]);

  const colors = TREND_COLORS[trendType];

  return (
    <div className="h-12 w-full mt-2">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <Line
            type="monotone"
            dataKey="factor"
            stroke={colors.fill}
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function ExternalTrendsPanel({ trends, onTrendChange, baselineYear }: Props) {
  const handleToggle = (type: ExternalTrendType) => {
    onTrendChange(
      trends.map((t) =>
        t.type === type ? { ...t, enabled: !t.enabled } : t
      )
    );
  };

  const handleIntensityChange = (type: ExternalTrendType, value: number) => {
    onTrendChange(
      trends.map((t) =>
        t.type === type ? { ...t, intensity: value } : t
      )
    );
  };

  const handleNoteChange = (type: ExternalTrendType, note: string) => {
    const safe = typeof note === "string" ? note : "";
    onTrendChange(
      trends.map((t) =>
        t.type === type ? { ...t, customNote: safe } : t
      )
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-[#0F2F4A]">Macro Decarbonization Trends</h3>
          <p className="text-sm text-gray-500 mt-1">
            Model systemic, external changes that reduce your footprint independent of direct action.
            Each trend applies a time-varying decarbonization curve to the affected scope(s).
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">Active trends</p>
          <p className="text-lg font-bold text-[#0F2F4A]">
            {trends.filter((t) => t.enabled).length} / {trends.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {trends.map((trend) => {
          const Icon = TREND_ICONS[trend.type];
          const colors = TREND_COLORS[trend.type];

          return (
            <div
              key={trend.type}
              className={`rounded-xl border p-5 transition-all ${
                trend.enabled
                  ? `${colors.bg} ${colors.border} shadow-sm`
                  : "bg-white border-gray-200 opacity-60"
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      trend.enabled ? colors.bg : "bg-gray-100"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={trend.enabled ? colors.text : "text-gray-400"}
                    />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-[#0F2F4A]">
                      {TREND_LABELS[trend.type]}
                    </h4>
                  </div>
                </div>
                <button
                  onClick={() => handleToggle(trend.type)}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    trend.enabled ? "bg-[#0B8F72]" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      trend.enabled ? "translate-x-5" : ""
                    }`}
                  />
                </button>
              </div>

              {/* Description */}
              <p className="text-xs text-gray-600 leading-relaxed mb-3">
                {TREND_DESCRIPTIONS[trend.type]}
              </p>

              {/* Curve Preview */}
              <TrendSparkline trendType={trend.type} baselineYear={baselineYear} />

              {/* Intensity Slider */}
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-gray-600">Intensity</label>
                  <span
                    className={`text-sm font-bold ${
                      trend.enabled ? colors.text : "text-gray-400"
                    }`}
                  >
                    {trend.intensity}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={trend.intensity}
                  onChange={(e) =>
                    handleIntensityChange(trend.type, Number(e.target.value))
                  }
                  disabled={!trend.enabled}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer disabled:opacity-40"
                  style={{
                    background: trend.enabled
                      ? `linear-gradient(to right, ${colors.fill} 0%, ${colors.fill} ${trend.intensity}%, #e5e7eb ${trend.intensity}%, #e5e7eb 100%)`
                      : "#e5e7eb",
                  }}
                />
              </div>

              {/* Custom Note */}
              <div className="mt-3">
                <label className="text-xs font-medium text-gray-600 mb-1 block">
                  Assumption
                </label>
                <input
                  value={typeof trend.customNote === "string" ? trend.customNote : ""}
                  onChange={(e) => handleNoteChange(trend.type, e.target.value)}
                  disabled={!trend.enabled}
                  className="w-full border rounded-lg px-3 py-1.5 text-xs text-black bg-white disabled:bg-gray-50 disabled:text-gray-400"
                  placeholder={TREND_PLACEHOLDERS[trend.type]}
                />
              </div>

              {/* Affected Scope Badge */}
              <div className="mt-3 flex gap-1.5">
                {trend.type === "GRID_DECARBONIZATION" && (
                  <span className="text-[10px] font-medium bg-blue-100 text-blue-700 rounded-full px-2 py-0.5">
                    Scope 2
                  </span>
                )}
                {trend.type === "FLEET_EV_PENETRATION" && (
                  <>
                    <span className="text-[10px] font-medium bg-green-100 text-green-700 rounded-full px-2 py-0.5">
                      Scope 1
                    </span>
                    <span className="text-[10px] font-medium bg-purple-100 text-purple-700 rounded-full px-2 py-0.5">
                      Scope 3
                    </span>
                  </>
                )}
                {trend.type === "SUPPLY_CHAIN_MATURATION" && (
                  <span className="text-[10px] font-medium bg-purple-100 text-purple-700 rounded-full px-2 py-0.5">
                    Scope 3
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
