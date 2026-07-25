"use client";

import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const trendData = [
  { month: "Jan", emissions: 420 },
  { month: "Feb", emissions: 390 },
  { month: "Mar", emissions: 450 },
  { month: "Apr", emissions: 410 },
  { month: "May", emissions: 370 },
];

const scopeData = [
  { name: "Scope 1", value: 25 },
  { name: "Scope 2", value: 35 },
  { name: "Scope 3", value: 40 },
];

const COLORS = ["#16a34a", "#2563eb", "#f59e0b"];

export default function OperationalCharts() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">

      {/* LINE CHART */}
      <div className="bg-white border rounded-lg p-4">
        <div className="flex justify-between mb-4">
          <h3 className="text-sm font-semibold">
            Emissions Trend
          </h3>

          <span className="text-xs text-gray-400">
            Last 5 months
          </span>
        </div>

        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData}>
              <XAxis dataKey="month" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />

              <Line
                type="monotone"
                dataKey="emissions"
                stroke="#16a34a"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* PIE CHART */}
      <div className="bg-white border rounded-lg p-4">
        <div className="flex justify-between mb-4">
          <h3 className="text-sm font-semibold">
            Scope Contribution
          </h3>

          <span className="text-xs text-gray-400">
            Current inventory
          </span>
        </div>

        <div className="h-[250px] flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={scopeData}
                dataKey="value"
                outerRadius={90}
                label
              >
                {scopeData.map((_, index) => (
                  <Cell
                    key={index}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>

              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}