"use client";

import { useState, useCallback, useRef, useEffect } from "react";

const MONTH_LABELS: Record<string, string> = {
  "01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr",
  "05": "May", "06": "Jun", "07": "Jul", "08": "Aug",
  "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dec",
};

function formatMonth(key: string): string {
  if (/^\d{4}-\d{2}$/.test(key)) {
    const [, mm] = key.split("-");
    return `${MONTH_LABELS[mm] || mm} ${key.slice(0, 4)}`;
  }
  return key;
}

type ChartView = "monthly" | "yearly";

type VisibleScopes = {
  scope1: boolean;
  scope2: boolean;
  scope3: boolean;
};

type TooltipData = {
  month: string;
  scope1: number;
  scope2: number;
  scope3: number;
  offsets: number;
};

function safeNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

const SCOPE_CONFIG = [
  { key: "scope1" as const, label: "Scope 1", color: "#0891b2" },
  { key: "scope2" as const, label: "Scope 2", color: "#fb923c" },
  { key: "scope3" as const, label: "Scope 3", color: "#facc15" },
];

export default function StackedMonthlyChart({
  data,
  view,
  showOffsets,
  visibleScopes,
}: {
  data: any[];
  view: ChartView;
  showOffsets: boolean;
  visibleScopes: VisibleScopes;
}) {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const tooltipRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback(
    (item: TooltipData, e: React.MouseEvent) => {
      setTooltip(item);
      setPos({ x: e.clientX, y: e.clientY });
    },
    []
  );

  const handleMouseLeave = useCallback(() => {
    setTooltip(null);
  }, []);

  useEffect(() => {
    if (!tooltip || !tooltipRef.current) return;
    const el = tooltipRef.current;
    const rect = el.getBoundingClientRect();
    const pad = 14;
    let tx = pos.x + pad;
    let ty = pos.y - rect.height - pad;
    if (tx + rect.width > window.innerWidth - 8)
      tx = pos.x - rect.width - pad;
    if (ty < 8) ty = pos.y + pad;
    el.style.left = `${tx}px`;
    el.style.top = `${ty}px`;
  }, [tooltip, pos]);

  if (!Array.isArray(data) || data.length === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center px-3">
        <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
          No emissions data yet
        </div>
      </div>
    );
  }

  const dataByMonth = new Map<
    string,
    { month: string; scope1: number; scope2: number; scope3: number; offsets: number }
  >();
  for (const raw of data) {
    const key = String(raw.month ?? "");
    if (key.length === 0) continue;
    const existing = dataByMonth.get(key);
    const row = {
      month: key,
      scope1: safeNum(raw.scope1),
      scope2: safeNum(raw.scope2),
      scope3: safeNum(raw.scope3),
      offsets: safeNum(raw.offsets),
    };
    if (existing) {
      existing.scope1 += row.scope1;
      existing.scope2 += row.scope2;
      existing.scope3 += row.scope3;
      existing.offsets += row.offsets;
    } else {
      dataByMonth.set(key, row);
    }
  }

  if (dataByMonth.size === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center px-3">
        <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
          No emissions data yet
        </div>
      </div>
    );
  }

  const EMPTY_MONTH = (m: string) => ({
    month: m,
    scope1: 0,
    scope2: 0,
    scope3: 0,
    offsets: 0,
  });

  const buildFullYear = (year: number) => {
    return Array.from({ length: 12 }, (_, i) => {
      const mm = String(i + 1).padStart(2, "0");
      const key = `${year}-${mm}`;
      return dataByMonth.get(key) ?? EMPTY_MONTH(key);
    });
  };

  let chartData: { month: string; scope1: number; scope2: number; scope3: number; offsets: number }[];

  if (view === "monthly") {
    const years = new Set<number>();
    for (const key of dataByMonth.keys()) {
      const y = parseInt(key.slice(0, 4), 10);
      if (Number.isFinite(y)) years.add(y);
    }
    if (years.size === 0) {
      return (
        <div className="h-[260px] flex items-center justify-center px-3">
          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
            No emissions data yet
          </div>
        </div>
      );
    }
    const latestYear = Math.max(...years);
    chartData = buildFullYear(latestYear);
  } else {
    const sorted = [...dataByMonth.values()].sort((a, b) =>
      a.month.localeCompare(b.month)
    );
    chartData = [
      {
        month: "Year",
        scope1: sorted.reduce((sum, m) => sum + m.scope1, 0),
        scope2: sorted.reduce((sum, m) => sum + m.scope2, 0),
        scope3: sorted.reduce((sum, m) => sum + m.scope3, 0),
        offsets: sorted.reduce((sum, m) => sum + m.offsets, 0),
      },
    ];
  }

  const maxPositive = Math.max(
    ...chartData.map(
      (m) =>
        (visibleScopes.scope1 ? m.scope1 : 0) +
        (visibleScopes.scope2 ? m.scope2 : 0) +
        (visibleScopes.scope3 ? m.scope3 : 0)
    ),
    1
  );

  const maxOffset = Math.max(
    ...chartData.map((m) => Math.abs(m.offsets)),
    1
  );

  const visibleScopesList = SCOPE_CONFIG.filter((s) => visibleScopes[s.key]);

  const TICK_COUNT = 5;
  const yTicks: number[] = [];
  for (let i = 0; i <= TICK_COUNT; i++) {
    yTicks.push(Math.round((maxPositive / TICK_COUNT) * i));
  }

  const BAR_AREA_HEIGHT = 140;
  const LABEL_WIDTH = 52;
  const TICK_SIZE = 4;

  return (
    <div className="flex overflow-x-auto select-none">
      {/* ── Y-axis: labels ── */}
      <div className="shrink-0 relative" style={{ width: `${LABEL_WIDTH}px` }}>
        {yTicks.slice().reverse().map((tick, i) => {
          const pct = (i / TICK_COUNT) * 100;
          return (
            <div
              key={`ytick-${i}`}
              className="absolute right-0 flex items-center justify-end"
              style={{
                top: `${pct}%`,
                transform: "translateY(-50%)",
                width: `${LABEL_WIDTH}px`,
              }}
            >
              <span className="text-[10px] text-slate-400 tabular-nums leading-none whitespace-nowrap pr-2">
                {tick}
              </span>
              {/* tick mark */}
              <div
                className="bg-slate-300 shrink-0"
                style={{ width: `${TICK_SIZE}px`, height: "1px" }}
              />
            </div>
          );
        })}
      </div>

      {/* ── Y-axis line + Chart body ── */}
      <div className="flex-1 min-w-0 flex flex-col border-l border-slate-300">
        {/* bar area */}
        <div className="relative" style={{ height: `${BAR_AREA_HEIGHT}px` }}>
          {/* horizontal grid lines (skip 0 — that's the X-axis) */}
          {yTicks.slice(1).map((tick, i) => (
            <div
              key={`grid-${i}`}
              className="absolute left-0 right-0 border-t border-dashed border-slate-200"
              style={{ bottom: `${(tick / maxPositive) * BAR_AREA_HEIGHT}px` }}
            />
          ))}

          {/* stacked bars */}
          <div className="absolute inset-0 flex items-end gap-2 px-2">
            {chartData.map((item) => {
              const h1 = visibleScopes.scope1
                ? (item.scope1 / maxPositive) * BAR_AREA_HEIGHT
                : 0;
              const h2 = visibleScopes.scope2
                ? (item.scope2 / maxPositive) * BAR_AREA_HEIGHT
                : 0;
              const h3 = visibleScopes.scope3
                ? (item.scope3 / maxPositive) * BAR_AREA_HEIGHT
                : 0;
              const offsetHeight =
                showOffsets && item.offsets
                  ? (Math.abs(item.offsets) / maxOffset) * 32
                  : 0;
              const hasBar = h1 > 0 || h2 > 0 || h3 > 0;
              const isActive = tooltip?.month === item.month;

              return (
                <div
                  key={item.month}
                  className="flex-1 min-w-[36px] flex flex-col items-center"
                  onMouseMove={(e) =>
                    handleMouseMove(
                      {
                        month: item.month,
                        scope1: item.scope1,
                        scope2: item.scope2,
                        scope3: item.scope3,
                        offsets: item.offsets,
                      },
                      e
                    )
                  }
                  onMouseLeave={handleMouseLeave}
                >
                  <div
                    className={`w-full max-w-[24px] flex flex-col justify-end rounded transition-opacity duration-150 z-10 ${
                      tooltip && !isActive ? "opacity-30" : "opacity-100"
                    }`}
                  >
                    {visibleScopes.scope3 && h3 > 0 && (
                      <div
                        className="bg-yellow-400 rounded-t"
                        style={{ height: `${h3}px` }}
                      />
                    )}
                    {visibleScopes.scope2 && h2 > 0 && (
                      <div
                        className="bg-orange-400"
                        style={{ height: `${h2}px` }}
                      />
                    )}
                    {visibleScopes.scope1 && h1 > 0 && (
                      <div
                        className="bg-cyan-600"
                        style={{ height: `${h1}px` }}
                      />
                    )}
                    {!hasBar && (
                      <div className="h-px bg-slate-200 w-full" />
                    )}
                  </div>

                  {showOffsets && offsetHeight > 0 && (
                    <div
                      className="w-[24px] bg-[#009879] rounded-b mt-px"
                      style={{ height: `${offsetHeight}px` }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* X-axis line — extends the border-l downward */}
        <div className="border-t border-slate-300" />

        {/* month labels */}
        <div className="flex gap-2 px-2 pt-1">
          {chartData.map((item) => {
            const isActive = tooltip?.month === item.month;
            const label =
              view === "monthly"
                ? MONTH_LABELS[item.month.slice(5, 7)] ?? item.month
                : formatMonth(item.month);
            return (
              <span
                key={item.month}
                className={`flex-1 min-w-[36px] text-center text-[10px] whitespace-nowrap transition-colors ${
                  isActive
                    ? "text-[#0f2f4a] font-semibold"
                    : "text-slate-500"
                }`}
              >
                {label}
              </span>
            );
          })}
        </div>
      </div>

      {tooltip && (
        <div
          ref={tooltipRef}
          className="fixed z-[9999] pointer-events-none"
          style={{ left: -9999, top: -9999 }}
        >
          <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-lg shadow-lg shadow-black/8 px-3.5 py-2.5 min-w-[170px]">
            <div className="text-[11px] font-semibold text-slate-800 mb-2 pb-1.5 border-b border-slate-200/60">
              {formatMonth(tooltip.month)}
            </div>

            <div className="space-y-1">
              {visibleScopesList.map((scope) => {
                const value = tooltip[scope.key];
                return (
                  <div
                    key={scope.key}
                    className="flex items-center justify-between gap-5 text-[11px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ backgroundColor: scope.color }}
                      />
                      <span className="text-slate-600">{scope.label}</span>
                    </div>
                    <span className="font-medium text-slate-800 tabular-nums whitespace-nowrap">
                      {value.toFixed(2)}{" "}
                      <span className="text-slate-400 font-normal text-[10px]">
                        tCO₂e
                      </span>
                    </span>
                  </div>
                );
              })}

              <div className="flex items-center justify-between gap-5 text-[11px] pt-1.5 mt-1 border-t border-slate-200/60">
                <span className="text-slate-500 font-medium">Total</span>
                <span className="font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                  {(
                    (visibleScopes.scope1 ? tooltip.scope1 : 0) +
                    (visibleScopes.scope2 ? tooltip.scope2 : 0) +
                    (visibleScopes.scope3 ? tooltip.scope3 : 0)
                  ).toFixed(2)}{" "}
                  <span className="text-slate-400 font-normal text-[10px]">
                    tCO₂e
                  </span>
                </span>
              </div>

              {showOffsets && tooltip.offsets > 0 && (
                <div className="flex items-center justify-between gap-5 text-[11px] pt-1 mt-1 border-t border-slate-200/60">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-sm shrink-0 bg-[#009879]" />
                    <span className="text-slate-500">Offsets</span>
                  </div>
                  <span className="font-medium text-[#009879] tabular-nums whitespace-nowrap">
                    {tooltip.offsets.toFixed(2)}{" "}
                    <span className="text-slate-400 font-normal text-[10px]">
                      tCO₂e
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
