"use client";

import { useState } from "react";
import { ReportingFramework, AggregatedData } from "@/lib/ghg/reporting";
import PolicyVaultTab from "./PolicyVaultTab";
import PeerBenchmarkTab from "./PeerBenchmarkTab";

type IntelligenceSidebarProps = {
  framework: ReportingFramework;
  sectionId: string;
  company: string;
  syncData: AggregatedData | null;
  currentContent: string;
  onInsertInspiration: (content: string) => void;
  onRewriteWithPolicy: (rewritten: string) => void;
};

type Tab = "policy" | "peers";

export default function IntelligenceSidebar({
  framework,
  sectionId,
  company,
  syncData,
  currentContent,
  onInsertInspiration,
  onRewriteWithPolicy,
}: IntelligenceSidebarProps) {
  const [activeTab, setActiveTab] = useState<Tab>("policy");

  return (
    <div className="flex flex-col h-full">
      <div className="flex border-b border-gray-200 bg-white">
        <button
          onClick={() => setActiveTab("policy")}
          className={`flex-1 py-2.5 text-xs font-semibold transition-colors ${
            activeTab === "policy"
              ? "text-[#009879] border-b-2 border-[#009879]"
              : "text-gray-400 hover:text-gray-600"
          }`}
        >
          Policy Vault
        </button>
        <button
          onClick={() => setActiveTab("peers")}
          className={`flex-1 py-2.5 text-xs font-semibold transition-colors ${
            activeTab === "peers"
              ? "text-[#009879] border-b-2 border-[#009879]"
              : "text-gray-400 hover:text-gray-600"
          }`}
        >
          Peers
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === "policy" ? (
          <PolicyVaultTab
            company={company}
            sectionId={sectionId}
            syncData={syncData}
            currentContent={currentContent}
            onRewriteWithPolicy={onRewriteWithPolicy}
          />
        ) : (
          <PeerBenchmarkTab
            framework={framework}
            sectionId={sectionId}
            onInsertInspiration={onInsertInspiration}
          />
        )}
      </div>
    </div>
  );
}
