"use client";

export default function OtherPage() {
  return (
    <div className="min-h-screen bg-[#f7fafc] px-8 py-5 text-[#0f2f4a]">
      <div className="max-w-[960px] mx-auto">
        <div className="mb-6">
          <h1 className="text-[22px] font-bold">Other Emissions</h1>
          <p className="text-xs text-slate-500">
            Miscellaneous emissions not captured by other categories
          </p>
        </div>
        <div className="bg-white border rounded-xl p-8 text-center text-sm text-slate-500">
          <p className="font-semibold">Need to do</p>
          <p className="text-xs mt-1">This module is under development.</p>
        </div>
      </div>
    </div>
  );
}
