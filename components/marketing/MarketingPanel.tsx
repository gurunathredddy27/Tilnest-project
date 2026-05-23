"use client";

import { useEffect, useState } from "react";

const slides = [
  {
    title: "Enterprise-Grade Security",
    description:
      "Your data is protected with bank-level encryption, multi-factor authentication, and regular security audits.",
    stats: [
      { value: "99.9%", label: "Uptime" },
      { value: "500+", label: "Enterprises" },
      { value: "24/7", label: "Support" },
    ],
  },

  {
    title: "Scenario Analysis",
    description:
      "Analyze enterprise governance scenarios with real-time compliance intelligence and predictive insights.",
    stats: [
      { value: "50K+", label: "Reports" },
      { value: "120+", label: "Countries" },
      { value: "AI", label: "Powered" },
    ],
  },

  {
    title: "Compliance Automation",
    description:
      "Automate reporting workflows, stakeholder analysis, and enterprise audit management.",
    stats: [
      { value: "80%", label: "Automation" },
      { value: "SOC2", label: "Certified" },
      { value: "GDPR", label: "Ready" },
    ],
  },

  {
    title: "Decision Intelligence",
    description:
      "Enable strategic enterprise decisions with advanced governance dashboards and analytics.",
    stats: [
      { value: "Real-Time", label: "Insights" },
      { value: "100+", label: "Teams" },
      { value: "Secure", label: "Platform" },
    ],
  },
];

export default function MarketingPanel() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const slide = slides[current];

  return (
    <div className="w-full h-full flex flex-col items-center justify-center px-16 text-[#0f2f4a]">
      {/* TITLE */}
      <div className="mb-6 w-full max-w-[420px]">
        <h1 className="text-[26px] font-bold text-[#0f2f4a]">
          Tilnest
        </h1>

        <p className="text-[12px] text-[#0f2f4a]/70 mt-1">
          Enterprise Compliance & Scenario Analysis Platform
        </p>
      </div>

      {/* CARD */}
      <div className="bg-white/35 backdrop-blur-sm border border-white/40 rounded-3xl p-6 w-full max-w-[420px] min-h-[170px] transition-all duration-500">

        {/* ICON */}
        <div className="w-11 h-11 rounded-xl bg-[#5b8c63] flex items-center justify-center text-white text-lg mb-4">
          ✓
        </div>

        {/* TITLE */}
        <h2 className="text-[18px] font-semibold mb-3">
          {slide.title}
        </h2>

        {/* DESCRIPTION */}
        <p className="text-[#0f2f4a]/75 leading-5 text-[13px]">
          {slide.description}
        </p>
      </div>

      {/* pagination indicators or dot */}
      <div className="flex justify-center gap-3 mt-8">
        {slides.map((_, index) => (
          <div
            key={index}
            className={`h-2 rounded-full transition-all duration-300 ${
              current === index
                ? "w-8 bg-[#0f2f4a]"
                : "w-2 bg-[#0f2f4a]/30"
            }`}
          />
        ))}
      </div>

      {/* STATS */}
<div className="flex justify-between mt-6 w-full max-w-[420px]">
  {slide.stats.map((item, index) => (
    <div key={index} className="flex flex-col items-center text-center leading-tight">
      <h3 className="text-[20px] font-semibold text-[#0f2f4a]">
        {item.value}
      </h3>

      <p className="text-[11px] text-[#0f2f4a]/60 mt-0.5">
        {item.label}
      </p>
    </div>
  ))}
</div>

    </div>
  );
}