"use client";

type Props = {
  title?: string;
  description?: string;
};

export default function SoldProductsHeroCard({
  title = "Sold Products & Downstream Lifecycle",
  description = "Classify your products and calculate Scope 3 emissions across Categories 10 (Processing), 11 (Use of Sold Products), and 12 (End-of-Life Treatment).",
}: Props) {
  return (
    <div className="rounded-xl bg-gradient-to-br from-[#0f2f4a] to-[#1a4a6e] p-6 text-white shadow-lg">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-[#007a5a] p-2">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        </div>
        <div>
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm text-gray-300">{description}</p>
        </div>
      </div>
    </div>
  );
}
