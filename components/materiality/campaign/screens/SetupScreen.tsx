"use client";

import { useState, useCallback } from "react";
import type { CampaignRecipient, Campaign, CampaignEmailTemplate } from "@/lib/materiality";
import { DEFAULT_EMAIL_TEMPLATES } from "@/lib/materiality";

type Props = {
  assessmentId: string;
  companyName: string;
  recipients: CampaignRecipient[];
  onBack: () => void;
  onCampaignCreated: (campaign: Campaign) => void;
};

type EmailTab = "impact" | "financial" | "combined";

export default function SetupScreen({
  assessmentId,
  companyName,
  recipients,
  onBack,
  onCampaignCreated,
}: Props) {
  const [campaignName, setCampaignName] = useState("");
  const [deadline, setDeadline] = useState("");
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [activeEmailTab, setActiveEmailTab] = useState<EmailTab>("combined");
  const [selectedRecipientIdx, setSelectedRecipientIdx] = useState(0);
  const [sending, setSending] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);

  const selectedRecipient = recipients[selectedRecipientIdx];

  const impactCount = recipients.filter((r) => r.bucketType === "impact" || r.bucketType === "both").length;
  const financialCount = recipients.filter((r) => r.bucketType === "financial" || r.bucketType === "both").length;
  const combinedCount = recipients.filter((r) => r.bucketType === "both").length;

  const placeholderReplace = (template: string) => {
    const stakeholderName = selectedRecipient?.stakeholderGroupName || "Stakeholder";
    return template
      .replace(/\{\{name\}\}/g, stakeholderName)
      .replace(/\{\{company\}\}/g, companyName)
      .replace(/\{\{surveyUrl\}\}/g, "javascript:void(0)")
      .replace(/\{\{year\}\}/g, new Date().getFullYear().toString());
  };

  const handleStartSurvey = useCallback(async () => {
    if (!selectedRecipient) return;
    setPreviewLoading(true);
    try {
      const res = await fetch("/api/survey/generate-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessmentId,
          stakeholderGroupId: selectedRecipient.stakeholderGroupId,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        alert("Failed to generate survey link: " + (data.message || "Unknown error"));
        return;
      }
      window.open(data.surveyUrl, "_blank");
    } catch (err) {
      alert("Failed to generate survey link: " + String(err));
    } finally {
      setPreviewLoading(false);
    }
  }, [assessmentId, selectedRecipient]);

  const handleLaunch = useCallback(async () => {
    if (!campaignName.trim()) {
      alert("Please enter a campaign name.");
      return;
    }

    setSending(true);
    try {
      const createRes = await fetch("/api/materiality/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessmentId,
          campaignName: campaignName.trim(),
          deadline: deadline || null,
          reminderEnabled,
          recipients,
          emailTemplate: DEFAULT_EMAIL_TEMPLATES,
        }),
      });
      const createData = await createRes.json();
      if (!createData.success) {
        alert("Failed to create campaign: " + (createData.message || "Unknown error"));
        return;
      }

      const sendRes = await fetch(`/api/materiality/campaigns/${createData.campaign._id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const sendData = await sendRes.json();
      if (!sendData.success) {
        alert("Campaign created but sending failed: " + (sendData.message || "Unknown error"));
        return;
      }

      onCampaignCreated(createData.campaign);
    } catch (err) {
      alert("Failed to launch campaign: " + String(err));
    } finally {
      setSending(false);
    }
  }, [assessmentId, campaignName, deadline, reminderEnabled, recipients, onCampaignCreated]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4">
      {/* Left Pane — Config */}
      <div className="space-y-3">
        <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-semibold text-[#0F2F4A] uppercase tracking-wider">Campaign Details</h3>
          <div>
            <label className="text-[11px] text-gray-500 uppercase tracking-wider block mb-1">Campaign Name</label>
            <input
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="e.g. Q3 2026 Impact Survey"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all"
            />
          </div>
          <div>
            <label className="text-[11px] text-gray-500 uppercase tracking-wider block mb-1">Deadline</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs text-black outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all"
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#0F2F4A]">Enable Reminders</p>
              <p className="text-[10px] text-gray-500 mt-0.5">Send follow-up to non-respondents</p>
            </div>
            <button
              type="button"
              onClick={() => setReminderEnabled(!reminderEnabled)}
              className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${reminderEnabled ? "bg-[#0B8F72]" : "bg-gray-300"}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${reminderEnabled ? "translate-x-4" : ""}`}
              />
            </button>
          </div>
        </div>

        {/* Recipient Breakdown */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-xs font-semibold text-[#0F2F4A] mb-2">Recipients</h3>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Impact Track</span>
              <span className="font-semibold text-emerald-600">{impactCount}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Financial Track</span>
              <span className="font-semibold text-blue-600">{financialCount}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Both Tracks</span>
              <span className="font-semibold text-purple-600">{combinedCount}</span>
            </div>
            <div className="border-t border-gray-100 pt-1.5 mt-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F2F4A]">Total</span>
                <span className="font-bold text-[#0F2F4A]">{recipients.length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2">
          <button
            onClick={handleLaunch}
            disabled={sending || !campaignName.trim()}
            className="w-full bg-[#0F2F4A] text-white rounded-lg px-5 py-2 text-xs font-medium hover:bg-[#0F2F4A]/90 disabled:opacity-50 transition-colors"
          >
            {sending ? "Launching..." : "Launch Campaign & Send Magic Links"}
          </button>
          <button
            onClick={onBack}
            className="w-full border border-gray-200 text-gray-600 rounded-lg px-5 py-2 text-xs font-medium hover:bg-gray-50 transition-colors"
          >
            Back to Directory
          </button>
        </div>
      </div>

      {/* Right Pane */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          {(["impact", "financial", "combined"] as EmailTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveEmailTab(tab)}
              className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                activeEmailTab === tab
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "impact" ? "Impact Email" : tab === "financial" ? "Financial Email" : "Combined Email"}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-4">
          {/* Card 1 — Email Details */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 space-y-2">
            <div className="flex items-center gap-4">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider w-12 shrink-0">From</span>
              <span className="text-xs text-[#0F2F4A] font-medium">surveys@doublemat.io</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider w-12 shrink-0">To</span>
              {recipients.length > 0 ? (
                <select
                  value={selectedRecipientIdx}
                  onChange={(e) => setSelectedRecipientIdx(Number(e.target.value))}
                  style={{ color: "#000000", WebkitTextFillColor: "#000000" }}
                  className="text-xs font-medium border-none outline-none cursor-pointer truncate flex-1"
                >
                  {recipients.map((r, i) => (
                    <option key={i} value={i} style={{ color: "#000000" }}>
                      {r.email || ""}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs text-gray-400">[No recipients]</span>
              )}
            </div>
            <div className="flex items-start gap-4">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider w-12 shrink-0 pt-0.5">Subject</span>
              <span className="text-xs text-[#0F2F4A] font-semibold">
                {activeEmailTab === "impact"
                  ? "Your Input Matters: Double Materiality Impact Assessment"
                  : activeEmailTab === "financial"
                  ? "Your Input Matters: Double Materiality Financial Assessment"
                  : "Your Input Matters: Double Materiality Assessment"}
              </span>
            </div>
          </div>

          {/* Card 2 — Materiality Assessment Survey */}
          <div
            className="border border-gray-200 rounded-lg overflow-hidden"
            onClick={(e) => {
              const target = e.target as HTMLElement;
              if (target.tagName === "A" && target.textContent?.includes("Survey")) {
                e.preventDefault();
                handleStartSurvey();
              }
            }}
          >
            <div
              dangerouslySetInnerHTML={{
                __html: placeholderReplace(DEFAULT_EMAIL_TEMPLATES[activeEmailTab]),
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
