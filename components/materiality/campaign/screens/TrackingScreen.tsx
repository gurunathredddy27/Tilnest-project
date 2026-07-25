"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import type { Campaign, CampaignRecipient, CampaignTracking } from "@/lib/materiality";
import { computeTracking, CAMPAIGN_READINESS_THRESHOLD } from "@/lib/materiality";

type Props = {
  assessmentId: string;
  companyName: string;
  campaign: Campaign;
  onBack: () => void;
  onCampaignUpdate: (campaign: Campaign) => void;
};

function CircularProgress({ rate }: { rate: number }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  const offset = c - (rate / 100) * c;
  return (
    <div className="relative w-14 h-14">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#e5e7eb" strokeWidth="8" />
        <circle
          cx="50" cy="50" r={r} fill="none" stroke="#0B8F72" strokeWidth="8"
          strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-bold text-[#0F2F4A]">{rate}%</span>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: CampaignRecipient["status"] }) {
  const map: Record<string, { label: string; cls: string }> = {
    pending: { label: "Pending", cls: "bg-gray-100 text-gray-500" },
    sent: { label: "Sent", cls: "bg-amber-50 text-amber-700" },
    opened: { label: "Opened", cls: "bg-blue-50 text-blue-700" },
    responded: { label: "Responded", cls: "bg-emerald-50 text-emerald-700" },
    overdue: { label: "Overdue", cls: "bg-red-50 text-red-700" },
  };
  const { label, cls } = map[status] || map.pending;
  return (
    <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full ${cls}`}>
      {label}
    </span>
  );
}

function TrackBar({ label, sent, responded, color }: { label: string; sent: number; responded: number; color: string }) {
  const rate = sent > 0 ? Math.round((responded / sent) * 100) : 0;
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{label}</span>
        <span className="text-[10px] text-gray-500">{responded}/{sent} responded</span>
      </div>
      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${rate}%`, backgroundColor: color }}
        />
      </div>
      <p className="text-[10px] text-gray-400 mt-1">{rate}% completion</p>
    </div>
  );
}

const BUCKET_BADGES: Record<string, { label: string; cls: string }> = {
  both: { label: "Both", cls: "bg-purple-50 text-purple-700 ring-purple-200" },
  impact: { label: "Impact", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  financial: { label: "Financial", cls: "bg-blue-50 text-blue-700 ring-blue-200" },
};

export default function TrackingScreen({
  assessmentId,
  companyName,
  campaign,
  onBack,
  onCampaignUpdate,
}: Props) {
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [localCampaign, setLocalCampaign] = useState<Campaign>(campaign);

  useEffect(() => { setLocalCampaign(campaign); }, [campaign]);

  const tracking: CampaignTracking = useMemo(() => computeTracking(localCampaign), [localCampaign]);

  const handleResend = useCallback(async (stakeholderGroupId: string) => {
    setResendingId(stakeholderGroupId);
    try {
      const res = await fetch(`/api/materiality/campaigns/${localCampaign._id}/resend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stakeholderGroupId }),
      });
      const data = await res.json();
      if (!data.success) {
        alert("Resend failed: " + (data.message || "Unknown error"));
        return;
      }
      const updatedRecipients = localCampaign.recipients.map((r) =>
        r.stakeholderGroupId === stakeholderGroupId
          ? { ...r, status: "sent" as const, token: data.token, sentAt: new Date().toISOString() }
          : r
      );
      const updated = { ...localCampaign, recipients: updatedRecipients, updatedAt: new Date().toISOString() };
      setLocalCampaign(updated);
      onCampaignUpdate(updated);
    } catch (err) {
      alert("Resend failed: " + String(err));
    } finally {
      setResendingId(null);
    }
  }, [localCampaign, onCampaignUpdate]);

  return (
    <div className="space-y-3">
      {/* Readiness Banner */}
      <div className={`rounded-xl px-4 py-3 flex items-center gap-2.5 ${
        tracking.readinessThresholdMet
          ? "bg-emerald-50 border border-emerald-200"
          : "bg-amber-50 border border-amber-200"
      }`}>
        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
          tracking.readinessThresholdMet ? "bg-emerald-500" : "bg-amber-500"
        }`}>
          {tracking.readinessThresholdMet ? (
            <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01" />
            </svg>
          )}
        </div>
        <div>
          <p className={`text-xs font-semibold ${tracking.readinessThresholdMet ? "text-emerald-700" : "text-amber-700"}`}>
            {tracking.readinessThresholdMet ? "Sufficient Data Collected" : "Gathering Data"}
          </p>
          <p className="text-[10px] text-gray-500 mt-0.5">
            {tracking.readinessThresholdMet
              ? `Completion rate (${tracking.completionRate}%) exceeds ${CAMPAIGN_READINESS_THRESHOLD}% threshold`
              : `Completion rate: ${tracking.completionRate}% (threshold: ${CAMPAIGN_READINESS_THRESHOLD}%)`}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-3.5 text-center">
          <p className="text-2xl font-bold text-[#0F2F4A]">{tracking.totalSent}</p>
          <p className="text-[10px] text-gray-500 font-medium mt-0.5">Total Sent</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5 flex flex-col items-center">
          <CircularProgress rate={tracking.completionRate} />
          <p className="text-[10px] text-gray-500 font-medium mt-1.5">Completion Rate</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-3.5 text-center">
          <p className="text-2xl font-bold text-[#0F2F4A]">
            {tracking.avgResponseTimeHours !== null
              ? tracking.avgResponseTimeHours < 24
                ? `${tracking.avgResponseTimeHours}h`
                : `${Math.round(tracking.avgResponseTimeHours / 24)}d`
              : "—"}
          </p>
          <p className="text-[10px] text-gray-500 font-medium mt-0.5">Avg Response Time</p>
        </div>
      </div>

      {/* Track Progress Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TrackBar
          label="Impact Track"
          sent={tracking.impactTrack.sent}
          responded={tracking.impactTrack.responded}
          color="#0B8F72"
        />
        <TrackBar
          label="Financial Track"
          sent={tracking.financialTrack.sent}
          responded={tracking.financialTrack.responded}
          color="#3b82f6"
        />
      </div>

      {/* Status Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h3 className="text-xs font-semibold text-[#0F2F4A]">Recipient Status</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200">
                <th className="text-left font-semibold text-gray-500 uppercase tracking-wider px-4 py-2">Stakeholder</th>
                <th className="text-left font-semibold text-gray-500 uppercase tracking-wider px-4 py-2">Email</th>
                <th className="text-left font-semibold text-gray-500 uppercase tracking-wider px-4 py-2">Organization</th>
                <th className="text-center font-semibold text-gray-500 uppercase tracking-wider px-4 py-2">Track</th>
                <th className="text-center font-semibold text-gray-500 uppercase tracking-wider px-4 py-2">Status</th>
                <th className="text-left font-semibold text-gray-500 uppercase tracking-wider px-4 py-2">Sent</th>
                <th className="text-center font-semibold text-gray-500 uppercase tracking-wider px-4 py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {localCampaign.recipients.map((r) => {
                const bucketBadge = BUCKET_BADGES[r.bucketType] || BUCKET_BADGES.financial;
                return (
                  <tr key={r.stakeholderGroupId} className="hover:bg-gray-50/80 transition-colors">
                    <td className="px-4 py-2.5 font-medium text-[#0F2F4A]">{r.stakeholderGroupName}</td>
                    <td className="px-4 py-2.5 text-gray-500">
                      {r.email ? (
                        <span className="text-[#0F2F4A]">{r.email}</span>
                      ) : (
                        <span className="text-gray-400 italic">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-gray-500">
                      {r.organization ? (
                        <span className="text-[#0F2F4A]">{r.organization}</span>
                      ) : (
                        <span className="text-gray-400 italic">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full ring-1 ${bucketBadge.cls}`}>
                        {bucketBadge.label}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-center"><StatusPill status={r.status} /></td>
                    <td className="px-4 py-2.5 text-gray-500 text-[11px]">
                      {r.sentAt ? new Date(r.sentAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      {r.status !== "responded" && (
                        <button
                          onClick={() => handleResend(r.stakeholderGroupId)}
                          disabled={resendingId === r.stakeholderGroupId}
                          className="text-[11px] text-gray-500 hover:text-[#0B8F72] border border-gray-200 hover:border-[#0B8F72] rounded-lg px-2.5 py-1 font-medium transition-colors disabled:opacity-50"
                        >
                          {resendingId === r.stakeholderGroupId ? "Sending..." : "Resend Link"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Back Button */}
      <button
        onClick={onBack}
        className="border border-gray-200 text-gray-600 rounded-lg px-5 py-2 text-xs font-medium hover:bg-gray-50 transition-colors"
      >
        Back to Directory
      </button>
    </div>
  );
}
