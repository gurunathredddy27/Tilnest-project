"use client";

export default function DonutChart({
  total,
  scope1,
  scope2,
  scope3,
}: {
  total: number;
  scope1: number;
  scope2: number;
  scope3: number;
}) {
  const scopes = [
    { value: scope1, color: "#22c55e", label: "Scope 1" },
    { value: scope2, color: "#f97316", label: "Scope 2" },
    { value: scope3, color: "#3b82f6", label: "Scope 3" },
  ];

  const sum = scopes.reduce((a, b) => a + b.value, 0) || 1;

  let offset = 25;

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex justify-center items-center mb-3">
        <svg width="130" height="130" viewBox="0 0 36 36">
          {scopes.map((scope, i) => {
            const percent = (scope.value / sum) * 100;
            const circle = (
              <circle
                key={i}
                cx="18"
                cy="18"
                r="14"
                fill="transparent"
                stroke={scope.color}
                strokeWidth="7"
                strokeDasharray={`${percent} ${100 - percent}`}
                strokeDashoffset={offset}
                transform="rotate(-90 18 18)"
              />
            );
            offset -= percent;
            return circle;
          })}
        </svg>
        <div className="absolute text-center">
          <span className="text-lg font-bold text-[#0f2f4a]">
            {total.toFixed(1)}
          </span>
          <p className="text-[10px] text-gray-400">tCO₂e</p>
        </div>
      </div>

      <div className="flex gap-4 text-xs">
        {scopes.map((scope) => {
          const percent = sum > 0 ? (scope.value / sum) * 100 : 0;
          return (
            <div key={scope.label} className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: scope.color }}
              />
              <span className="text-slate-600">
                {scope.label} <strong>{percent.toFixed(0)}%</strong>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
