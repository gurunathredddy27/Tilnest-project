"use client";

import { useState, useCallback, useEffect, type ReactNode } from "react";
import type { StakeholderGroup, Campaign, CampaignRecipient } from "@/lib/materiality";
import DirectoryScreen from "./screens/DirectoryScreen";
import SetupScreen from "./screens/SetupScreen";
import TrackingScreen from "./screens/TrackingScreen";

type CampaignTab = "directory" | "setup" | "tracking";

type Props = {
  assessmentId: string;
  companyName: string;
  stakeholders: StakeholderGroup[];
  onBack: () => void;
};

const NAV_ITEMS: { key: CampaignTab; label: string; icon: ReactNode }[] = [
  {
    key: "directory",
    label: "Stakeholder Directory",
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    key: "setup",
    label: "Campaign Setup",
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
      </svg>
    ),
  },
  {
    key: "tracking",
    label: "Live Tracking",
    icon: (
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
];

export default function CampaignManager({ assessmentId, companyName, stakeholders, onBack }: Props) {
  const [activeTab, setActiveTab] = useState<CampaignTab>("directory");
  const [selectedRecipients, setSelectedRecipients] = useState<CampaignRecipient[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [activeCampaign, setActiveCampaign] = useState<Campaign | null>(null);

  const fetchCampaigns = useCallback(async () => {
    if (!assessmentId) return;
    try {
      const res = await fetch(`/api/materiality/campaigns?assessmentId=${assessmentId}`);
      const data = await res.json();
      if (data.success) setCampaigns(data.campaigns);
    } catch (err) {
      console.error("Failed to fetch campaigns", err);
    }
  }, [assessmentId]);

  useEffect(() => { fetchCampaigns(); }, [fetchCampaigns]);

  const handleSelectRecipients = useCallback((recipients: CampaignRecipient[]) => {
    setSelectedRecipients(recipients);
    setActiveTab("setup");
  }, []);

  const handleCampaignCreated = useCallback((campaign: Campaign) => {
    setActiveCampaign(campaign);
    setCampaigns((prev) => [campaign, ...prev]);
    setActiveTab("tracking");
  }, []);

  const handleViewCampaign = useCallback((campaign: Campaign) => {
    setActiveCampaign(campaign);
    setActiveTab("tracking");
  }, []);

  const handleBackToDirectory = useCallback(() => {
    setActiveCampaign(null);
    setSelectedRecipients([]);
    setActiveTab("directory");
  }, []);

  const navDisabled = (_key: CampaignTab) => {
    return false;
  };

  const headerInfo: Record<CampaignTab, { title: string; subtitle: string }> = {
    directory: {
      title: "Stakeholder Survey Directory",
      subtitle: "Manage contacts and finalize survey recipients for your campaign.",
    },
    setup: {
      title: "Campaign Setup",
      subtitle: "Configure your campaign, preview email templates, and launch.",
    },
    tracking: {
      title: activeCampaign?.campaignName ?? "Live Tracking",
      subtitle: activeCampaign
        ? `${activeCampaign.recipients.length} recipients · Created ${new Date(activeCampaign.createdAt).toLocaleDateString()}`
        : "Monitor campaign performance and stakeholder responses.",
    },
  };

  return (
    <div className="flex h-full w-full">
      {/* ── Left Sidebar ── */}
      <aside className="w-[220px] shrink-0 bg-[#0F172A] text-white flex flex-col">
        {/* Logo / Brand */}
        <div className="px-4 pt-5 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0B8F72] flex items-center justify-center text-white text-xs font-bold">
              TM
            </div>
            <div>
              <p className="text-xs font-semibold leading-tight">Materiality</p>
              <p className="text-[10px] text-gray-400 mt-0.5">Campaign Manager</p>
            </div>
          </div>
        </div>

        {/* Workspace */}
        <div className="px-2.5 mt-1">
          <p className="px-2.5 mb-1.5 text-[9px] font-semibold uppercase tracking-widest text-gray-500">
            Workspace
          </p>
          <nav className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.key;
              const disabled = navDisabled(item.key);
              return (
                <button
                  key={item.key}
                  onClick={() => !disabled && setActiveTab(item.key)}
                  disabled={disabled}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-[#0B8F72]/20 text-white"
                      : disabled
                      ? "text-gray-600 cursor-not-allowed"
                      : "text-gray-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <span className={isActive ? "text-[#0B8F72]" : ""}>{item.icon}</span>
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="mt-auto px-2.5 pb-4 space-y-0.5">
          <button className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            Notifications
          </button>
          <button className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Settings
          </button>
          <div className="border-t border-white/10 pt-2.5 mt-1.5">
            <div className="flex items-center gap-2.5 px-2.5">
              <div className="w-7 h-7 rounded-full bg-[#0B8F72] flex items-center justify-center text-white text-[10px] font-bold">
                GU
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium text-white truncate">Gurunath Reddy</p>
                <p className="text-[9px] text-gray-500 truncate">Consultant</p>
              </div>
              <button
                onClick={onBack}
                className="text-gray-500 hover:text-white transition-colors"
                title="Back to Assessment"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="shrink-0 bg-white border-b border-gray-200 px-6 py-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-sm font-bold text-[#0F2F4A]">{headerInfo[activeTab].title}</h1>
              <p className="text-[11px] text-gray-500 mt-0.5">{headerInfo[activeTab].subtitle}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  placeholder="Search stakeholders..."
                  className="w-56 border border-gray-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all bg-gray-50"
                />
              </div>
              <button className="relative p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#0B8F72]" />
              </button>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-6 py-4">
          {activeTab === "directory" && (
            <DirectoryScreen
              assessmentId={assessmentId}
              stakeholders={stakeholders}
              onSelectRecipients={handleSelectRecipients}
              onViewCampaign={handleViewCampaign}
              campaigns={campaigns}
            />
          )}
          {activeTab === "setup" && (
            <SetupScreen
              assessmentId={assessmentId}
              companyName={companyName}
              recipients={selectedRecipients}
              onBack={handleBackToDirectory}
              onCampaignCreated={handleCampaignCreated}
            />
          )}
          {activeTab === "tracking" && activeCampaign && (
            <TrackingScreen
              assessmentId={assessmentId}
              companyName={companyName}
              campaign={activeCampaign}
              onBack={handleBackToDirectory}
              onCampaignUpdate={setActiveCampaign}
            />
          )}
        </main>
      </div>
    </div>
  );
}
