"use client";

export default function Header() {
  return (
    <div className="flex items-center justify-between mb-5">
      <div>
        <h1 className="text-xl font-semibold text-[#0f2f4a]">
          System Overview
        </h1>

        <p className="text-xs text-[#0f2f4a]/60 mt-1">
          Live operational status of data ingestion and system health
        </p>
      </div>
    </div>
  );
}