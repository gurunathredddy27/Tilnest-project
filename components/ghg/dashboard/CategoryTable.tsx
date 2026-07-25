"use client";

import { useState } from "react";

export default function CategoryTable({ data }: { data: any[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (!data || data.length === 0) {
    return null;
  }

  return (
    <section className="bg-white rounded-xl border p-4 mt-5">
      <div className="mb-3">
        <h3 className="font-semibold text-sm">Detailed Category Table</h3>
        <p className="text-xs text-slate-500">
          Expand each scope to view category-level emissions.
        </p>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <div className="grid grid-cols-[2fr_1fr_1fr] bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500">
          <span>Category</span>
          <span>Emissions</span>
          <span>Percentage</span>
        </div>

        {data.map((row) => (
          <div key={row.category}>
            <button
              onClick={() =>
                setExpanded(expanded === row.category ? null : row.category)
              }
              className="w-full grid grid-cols-[2fr_1fr_1fr] px-4 py-3 border-t text-xs text-left hover:bg-slate-50"
            >
              <span className="font-semibold text-[#0f2f4a]">
                {expanded === row.category ? "−" : "+"} {row.category}
              </span>
              <span>{row.emissions.toFixed(2)} tCO₂e</span>
              <span>{row.percentage}%</span>
            </button>

            {expanded === row.category && (
              <div className="bg-slate-50">
                {row.children.length === 0 ? (
                  <div className="px-8 py-3 text-xs text-slate-400 border-t">
                    No line items recorded yet.
                  </div>
                ) : (
                  row.children.map((child: any) => (
                    <div
                      key={child.category}
                      className="grid grid-cols-[2fr_1fr_1fr] px-8 py-2 border-t text-xs"
                    >
                      <span>{child.category}</span>
                      <span>{child.emissions.toFixed(2)} tCO₂e</span>
                      <span>{child.percentage}%</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}