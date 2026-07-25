"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { StakeholderGroup, StakeholderCategory, ImpactWeights, FinancialWeights } from "@/lib/materiality";
import { STAKEHOLDER_CATEGORIES, DEFAULT_STAKEHOLDER_GROUPS } from "@/lib/materiality";
import StepFooter from "../widgets/StepFooter";

type Props = {
  assessmentId: string;
  stakeholders: StakeholderGroup[];
  onStakeholdersChange: (groups: StakeholderGroup[]) => void;
  onContinue: () => void;
  onBack: () => void;
  isFirstStep: boolean;
  onSave: () => Promise<boolean>;
};

let groupCounter = 0;
const nextGroupId = () => `stkh_${Date.now()}_${groupCounter++}`;

const defaultImpactWeights: ImpactWeights = { proximity: 3, dependency: 3, inabilityToRecover: 3 };
const defaultFinancialWeights: FinancialWeights = { capitalExposure: 3, strategicInfluence: 3, businessDependency: 3 };

function calcImpactScore(g: StakeholderGroup): number {
  if (!g.impactBucket) return 0;
  return (g.vulnerability ?? 3) * (g.proximity ?? 3);
}

function calcFinancialScore(g: StakeholderGroup): number {
  if (!g.financialBucket) return 0;
  return (g.influence ?? 3) * (g.interest ?? 3);
}

function calcImpactWeight(w: ImpactWeights): number {
  return (w.proximity + w.dependency + w.inabilityToRecover) / 3;
}

function calcFinancialWeight(w: FinancialWeights): number {
  return (w.capitalExposure + w.strategicInfluence + w.businessDependency) / 3;
}

function scoreBadge(score: number) {
  if (score >= 15) return { label: "High Priority", color: "text-emerald-700", bg: "bg-emerald-50", ring: "ring-emerald-200" };
  if (score >= 8) return { label: "Medium Priority", color: "text-amber-700", bg: "bg-amber-50", ring: "ring-amber-200" };
  if (score > 0) return { label: "Low Priority", color: "text-red-700", bg: "bg-red-50", ring: "ring-red-200" };
  return { label: "Not Scored", color: "text-gray-400", bg: "bg-gray-50", ring: "ring-gray-200" };
}

export default function StakeholderStep({ assessmentId, stakeholders, onStakeholdersChange, onContinue, onBack, isFirstStep, onSave }: Props) {
  const router = useRouter();
  const [openWeights, setOpenWeights] = useState<Set<string>>(new Set());
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<StakeholderCategory>("OTHER");
  const [generatingLink, setGeneratingLink] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [emailGroupId, setEmailGroupId] = useState<string | null>(null);
  const [emailAddress, setEmailAddress] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);

  useEffect(() => {
    if (stakeholders.length === 0) {
      const defaults: StakeholderGroup[] = DEFAULT_STAKEHOLDER_GROUPS.map((name) => ({
        id: nextGroupId(),
        name,
        category: "CUSTOMER" as StakeholderCategory,
        impactBucket: false,
        financialBucket: false,
        sendSurvey: false,
      }));
      onStakeholdersChange(defaults);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleWeights = useCallback((id: string) => {
    setOpenWeights((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const updateGroup = useCallback(
    (id: string, patch: Partial<StakeholderGroup>) => {
      onStakeholdersChange(
        stakeholders.map((g) => (g.id === id ? { ...g, ...patch } : g))
      );
    },
    [stakeholders, onStakeholdersChange]
  );

  const removeGroup = useCallback(
    (id: string) => {
      onStakeholdersChange(stakeholders.filter((g) => g.id !== id));
    },
    [stakeholders, onStakeholdersChange]
  );

  const addGroup = useCallback(() => {
    const name = newName.trim();
    if (!name) return;
    onStakeholdersChange([
      ...stakeholders,
      {
        id: nextGroupId(),
        name,
        category: newCategory,
        impactBucket: false,
        financialBucket: false,
        sendSurvey: false,
      },
    ]);
    setNewName("");
  }, [newName, newCategory, stakeholders, onStakeholdersChange]);

  const handleGenerateLink = useCallback(async (groupId: string) => {
    if (!assessmentId) return;
    setGeneratingLink(groupId);
    try {
      const saved = await onSave();
      if (!saved) {
        alert("Please save the assessment before generating a survey link.");
        return;
      }
      const res = await fetch("/api/survey/generate-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assessmentId, stakeholderGroupId: groupId }),
      });
      const data = await res.json();
      if (!data.success) {
        alert("Failed to generate survey link: " + (data.message || "Unknown error"));
        return;
      }
      onStakeholdersChange(
        stakeholders.map((g) =>
          g.id === groupId ? { ...g, surveyToken: data.token, surveySentAt: new Date().toISOString() } : g
        )
      );
    } catch (err) {
      alert("Failed to generate survey link: " + String(err));
    } finally {
      setGeneratingLink(null);
    }
  }, [assessmentId, stakeholders, onStakeholdersChange, onSave]);

  const handleCopyLink = useCallback((token: string, groupId: string) => {
    const url = `${window.location.origin}/survey/${token}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(groupId);
      setTimeout(() => setCopiedId(null), 2000);
    }).catch(() => {
      prompt("Copy this link:", url);
    });
  }, []);

  const handleSendEmail = useCallback(async (groupId: string) => {
    if (!assessmentId || !emailAddress.trim()) return;
    setSendingEmail(true);
    try {
      const res = await fetch("/api/survey/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assessmentId, stakeholderGroupId: groupId, to: emailAddress.trim() }),
      });
      const data = await res.json();
      if (!data.success) {
        alert(data.message || "Failed to send email");
        return;
      }
      onStakeholdersChange(
        stakeholders.map((g) =>
          g.id === groupId ? { ...g, surveySentAt: new Date().toISOString() } : g
        )
      );
      setEmailGroupId(null);
      setEmailAddress("");
    } catch (err) {
      alert("Failed to send email: " + String(err));
    } finally {
      setSendingEmail(false);
    }
  }, [assessmentId, emailAddress, stakeholders, onStakeholdersChange]);

  const groupsWithScores = useMemo(() => {
    return stakeholders.map((g) => {
      const impactScore = calcImpactScore(g);
      const financialScore = calcFinancialScore(g);
      const maxScore = Math.max(impactScore, financialScore);
      return { ...g, impactScore, financialScore, maxScore };
    });
  }, [stakeholders]);

  const topScorerIds = useMemo(() => {
    const maxScore = Math.max(0, ...groupsWithScores.map((g) => g.maxScore));
    return new Set(groupsWithScores.filter((g) => g.maxScore === maxScore && maxScore > 0).map((g) => g.id));
  }, [groupsWithScores]);

  const weightStrengths = useMemo(() => {
    const map: Record<string, number> = {};
    const surveyed = groupsWithScores.filter((g) => g.sendSurvey && openWeights.has(g.id));
    const totals = surveyed.map((g) => {
      const iw = g.impactWeights ?? defaultImpactWeights;
      const fw = g.financialWeights ?? defaultFinancialWeights;
      const score = calcImpactWeight(iw) + calcFinancialWeight(fw);
      return { id: g.id, total: score };
    });
    const grandTotal = totals.reduce((s, t) => s + t.total, 0);
    totals.forEach((t) => {
      map[t.id] = grandTotal > 0 ? (t.total / grandTotal) * 100 : 0;
    });
    return map;
  }, [groupsWithScores, openWeights]);

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-5">
      {/* Page Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-bold text-[#0F2F4A]">Stakeholder Routing & Prioritization</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Categorize stakeholders and prioritize who receives the materiality survey
          </p>
        </div>
        {assessmentId && (
          <button
            onClick={() => router.push(`/dashboard/materiality/campaign?id=${assessmentId}`)}
            className="inline-flex items-center gap-2 bg-[#0F2F4A] text-white rounded-lg px-3 py-2 text-xs font-medium hover:bg-[#0F2F4A]/90 transition-colors shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            Manage Campaigns
          </button>
        )}
      </div>

      {/* Stakeholder Cards */}
      <div className="space-y-4">
        {groupsWithScores.map((g) => {
          const isWeightsOpen = openWeights.has(g.id);
          const iw = g.impactWeights ?? defaultImpactWeights;
          const fw = g.financialWeights ?? defaultFinancialWeights;
          const iwAvg = calcImpactWeight(iw);
          const fwAvg = calcFinancialWeight(fw);
          const ws = weightStrengths[g.id] ?? 0;
          const canSurvey = topScorerIds.has(g.id);
          const badge = scoreBadge(g.maxScore);

          return (
            <div key={g.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 transition-all hover:shadow-md">
              {/* ── Card Header ── */}
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <input
                    value={g.name}
                    onChange={(e) => updateGroup(g.id, { name: e.target.value })}
                    className="flex-1 min-w-0 text-sm font-semibold text-[#0F2F4A] bg-transparent outline-none border-b border-transparent focus:border-[#0B8F72] transition-colors"
                  />
                  <select
                    value={g.category}
                    onChange={(e) => updateGroup(g.id, { category: e.target.value as StakeholderCategory })}
                    className="shrink-0 border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700 bg-gray-50 outline-none focus:border-[#0B8F72] focus:bg-white transition-colors"
                  >
                    {STAKEHOLDER_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => removeGroup(g.id)}
                  className="shrink-0 p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  title="Remove stakeholder"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>

              {/* ── Double Materiality Bucket Selection ── */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                {/* Impact Bucket Card */}
                <button
                  type="button"
                  onClick={() => {
                    const checked = !g.impactBucket;
                    updateGroup(g.id, {
                      impactBucket: checked,
                      vulnerability: checked ? 3 : undefined,
                      proximity: checked ? 3 : undefined,
                    });
                  }}
                  className={`flex items-start gap-3 p-3 rounded-lg border-2 text-left transition-all ${
                    g.impactBucket
                      ? "border-[#0B8F72] bg-[#0B8F72]/5"
                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50"
                  }`}
                >
                  <div className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                    g.impactBucket ? "border-[#0B8F72] bg-[#0B8F72]" : "border-gray-300"
                  }`}>
                    {g.impactBucket && (
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold ${g.impactBucket ? "text-[#0B8F72]" : "text-gray-700"}`}>
                      Impact Bucket
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                      Experiences physical, social or economic consequences
                    </p>
                  </div>
                </button>

                {/* Financial Bucket Card */}
                <button
                  type="button"
                  onClick={() => {
                    const checked = !g.financialBucket;
                    updateGroup(g.id, {
                      financialBucket: checked,
                      influence: checked ? 3 : undefined,
                      interest: checked ? 3 : undefined,
                    });
                  }}
                  className={`flex items-start gap-3 p-3 rounded-lg border-2 text-left transition-all ${
                    g.financialBucket
                      ? "border-[#0B8F72] bg-[#0B8F72]/5"
                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50"
                  }`}
                >
                  <div className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                    g.financialBucket ? "border-[#0B8F72] bg-[#0B8F72]" : "border-gray-300"
                  }`}>
                    {g.financialBucket && (
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold ${g.financialBucket ? "text-[#0B8F72]" : "text-gray-700"}`}>
                      Financial Bucket
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                      Provides capital, regulates or dictates financial survival
                    </p>
                  </div>
                </button>
              </div>

              {/* ── Prioritization Section ── */}
              {(g.impactBucket || g.financialBucket) && (
                <div className="bg-gray-50 rounded-lg p-3 mb-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Impact Prioritization */}
                    {g.impactBucket && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Impact Prioritization</p>
                          <div className={`inline-flex items-center gap-2 px-2 py-0.5 rounded-full text-xs font-semibold ring-1 ${badge.bg} ${badge.color} ${badge.ring}`}>
                            <span className="text-sm font-bold">{g.impactScore}</span>
                            <span className="opacity-70">V × P</span>
                          </div>
                        </div>
                        <SliderRow
                          label="Vulnerability"
                          value={g.vulnerability ?? 3}
                          onChange={(v) => updateGroup(g.id, { vulnerability: v })}
                        />
                        <SliderRow
                          label="Proximity"
                          value={g.proximity ?? 3}
                          onChange={(v) => updateGroup(g.id, { proximity: v })}
                        />
                      </div>
                    )}

                    {/* Financial Prioritization */}
                    {g.financialBucket && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Financial Prioritization</p>
                          <div className={`inline-flex items-center gap-2 px-2 py-0.5 rounded-full text-xs font-semibold ring-1 ${badge.bg} ${badge.color} ${badge.ring}`}>
                            <span className="text-sm font-bold">{g.financialScore}</span>
                            <span className="opacity-70">I × I</span>
                          </div>
                        </div>
                        <SliderRow
                          label="Influence"
                          value={g.influence ?? 3}
                          onChange={(v) => updateGroup(g.id, { influence: v })}
                        />
                        <SliderRow
                          label="Interest"
                          value={g.interest ?? 3}
                          onChange={(v) => updateGroup(g.id, { interest: v })}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── Divider ── */}
              <div className="border-t border-gray-100 my-3" />

              {/* ── Survey Toggle + Weight Strength Row ── */}
              <div className="flex items-center justify-between flex-wrap gap-4">
                {/* Survey Toggle */}
                <div className="flex items-center gap-2">
                  <button
                    role="switch"
                    aria-checked={g.sendSurvey}
                    disabled={!canSurvey}
                    onClick={() => updateGroup(g.id, { sendSurvey: !g.sendSurvey })}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#0B8F72] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 ${
                      g.sendSurvey ? "bg-[#0B8F72]" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                        g.sendSurvey ? "translate-x-[18px]" : "translate-x-1"
                      }`}
                    />
                  </button>
                  <div>
                    <span className={`text-xs font-medium ${canSurvey ? "text-gray-700" : "text-gray-400"}`}>
                      {g.sendSurvey ? "Survey Eligible" : "Send Survey"}
                    </span>
                    {!canSurvey && g.maxScore === 0 && (
                      <p className="text-[11px] text-gray-400 mt-0.5">Select a bucket and set scores first</p>
                    )}
                  </div>
                </div>

                {/* Survey Link Actions */}
                {g.sendSurvey && (
                  <div className="flex items-center gap-2 flex-wrap">
                    {g.surveyToken ? (
                      <>
                        <span className="text-xs text-emerald-600 font-medium bg-emerald-50 px-2.5 py-1 rounded-full">Link ready</span>
                        <button
                          onClick={() => handleCopyLink(g.surveyToken!, g.id)}
                          className="text-[11px] bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg px-2.5 py-1 font-medium transition-colors"
                        >
                          {copiedId === g.id ? "Copied!" : "Copy Link"}
                        </button>
                        <button
                          onClick={() => setEmailGroupId(emailGroupId === g.id ? null : g.id)}
                          className={`text-[11px] rounded-lg px-2.5 py-1 font-medium transition-colors ${
                            emailGroupId === g.id
                              ? "bg-[#0B8F72] text-white"
                              : "bg-[#0B8F72]/10 hover:bg-[#0B8F72]/20 text-[#0B8F72]"
                          }`}
                        >
                          Send Email
                        </button>
                        {g.surveySubmittedAt && (
                          <span className="text-xs text-[#0B8F72] font-medium bg-[#0B8F72]/10 px-2.5 py-1 rounded-full">Submitted</span>
                        )}
                      </>
                    ) : (
                      <button
                        onClick={() => handleGenerateLink(g.id)}
                        disabled={generatingLink === g.id || !assessmentId}
                        className="text-xs bg-[#0B8F72]/10 hover:bg-[#0B8F72]/20 text-[#0B8F72] rounded-lg px-3 py-1.5 font-medium transition-colors disabled:opacity-50"
                      >
                        {generatingLink === g.id ? "Generating..." : "Generate Link"}
                      </button>
                    )}
                  </div>
                )}

                {/* Email Input Form */}
                {g.sendSurvey && emailGroupId === g.id && (
                  <div className="mt-3 flex items-center gap-2 bg-gray-50 rounded-lg p-3">
                    <input
                      type="email"
                      value={emailAddress}
                      onChange={(e) => setEmailAddress(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendEmail(g.id)}
                      placeholder="Recipient email address..."
                      className="flex-1 border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 bg-white transition-all"
                    />
                    <button
                      onClick={() => handleSendEmail(g.id)}
                      disabled={sendingEmail || !emailAddress.trim() || !/\S+@\S+\.\S+/.test(emailAddress.trim())}
                      className="text-[11px] bg-[#0B8F72] text-white rounded-lg px-3 py-1.5 font-medium hover:bg-[#0B8F72]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      {sendingEmail ? "Sending..." : "Send"}
                    </button>
                    <button
                      onClick={() => { setEmailGroupId(null); setEmailAddress(""); }}
                      className="text-xs text-gray-500 hover:text-gray-700 px-2 py-2 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {/* Weight Strength + Configure Weights */}
                {g.sendSurvey && (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs text-gray-500">Weight Strength:</span>
                      <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0B8F72] transition-all duration-300"
                          style={{ width: `${Math.max(ws, 2)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-[#0B8F72] tabular-nums">{ws.toFixed(0)}%</span>
                    </div>
                    <button
                      onClick={() => toggleWeights(g.id)}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium rounded-lg px-3 py-1.5 transition-colors ${
                        isWeightsOpen
                          ? "bg-[#0B8F72] text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                      </svg>
                      {isWeightsOpen ? "Hide Weights" : "Configure Weights"}
                    </button>
                  </div>
                )}
              </div>

              {/* ── Weighting Panel (Expandable) ── */}
              {isWeightsOpen && g.sendSurvey && (
                <div className="mt-5 border border-gray-200 rounded-xl p-6 bg-gray-50/50">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <p className="text-sm font-semibold text-[#0F2F4A]">Weighting Matrix</p>
                      <p className="text-xs text-gray-500 mt-0.5">Define how much this group&apos;s response influences the baseline</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">Strength:</span>
                      <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0B8F72] transition-all duration-300"
                          style={{ width: `${Math.max(ws, 2)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-[#0B8F72] tabular-nums">{ws.toFixed(0)}%</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Impact Weighting */}
                    <div className="space-y-4">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Impact Weight</p>
                      <SliderRow
                        label="Proximity"
                        value={iw.proximity}
                        onChange={(v) => updateGroup(g.id, { impactWeights: { ...iw, proximity: v } })}
                      />
                      <SliderRow
                        label="Dependency"
                        value={iw.dependency}
                        onChange={(v) => updateGroup(g.id, { impactWeights: { ...iw, dependency: v } })}
                      />
                      <SliderRow
                        label="Inability to Recover"
                        value={iw.inabilityToRecover}
                        onChange={(v) => updateGroup(g.id, { impactWeights: { ...iw, inabilityToRecover: v } })}
                      />
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-xs text-gray-500">Vulnerability Weight:</span>
                        <span className="text-sm font-bold text-[#0B8F72]">{iwAvg.toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Financial Weighting */}
                    <div className="space-y-4">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Financial Weight</p>
                      <SliderRow
                        label="Capital Exposure"
                        value={fw.capitalExposure}
                        onChange={(v) => updateGroup(g.id, { financialWeights: { ...fw, capitalExposure: v } })}
                      />
                      <SliderRow
                        label="Strategic Influence"
                        value={fw.strategicInfluence}
                        onChange={(v) => updateGroup(g.id, { financialWeights: { ...fw, strategicInfluence: v } })}
                      />
                      <SliderRow
                        label="Business Dependency"
                        value={fw.businessDependency}
                        onChange={(v) => updateGroup(g.id, { financialWeights: { ...fw, businessDependency: v } })}
                      />
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-xs text-gray-500">Financial Weight:</span>
                        <span className="text-sm font-bold text-[#0B8F72]">{fwAvg.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Add Stakeholder Card ── */}
      <div className="bg-white rounded-lg border-2 border-dashed border-gray-200 p-4 hover:border-[#0B8F72]/30 transition-colors">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Add Stakeholder Group</p>
        <div className="flex items-center gap-3">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addGroup()}
            placeholder="Enter stakeholder group name..."
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-xs text-black placeholder:text-gray-400 outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as StakeholderCategory)}
            className="w-36 border border-gray-200 rounded-lg px-2.5 py-2 text-xs text-black bg-white outline-none focus:border-[#0B8F72] focus:ring-1 focus:ring-[#0B8F72]/20 transition-all"
          >
            {STAKEHOLDER_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <button
            onClick={addGroup}
            disabled={!newName.trim()}
            className="flex items-center gap-1.5 bg-[#0B8F72] text-white rounded-lg px-4 py-2 text-xs font-medium hover:bg-[#0B8F72]/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add
          </button>
        </div>
      </div>

      {/* Save & Continue */}
      <StepFooter onBack={onBack} onContinue={onContinue} isFirstStep={isFirstStep} />
    </div>
  );
}

/* ─── Slider Row ─── */
function SliderRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const pct = ((value - 1) / 4) * 100;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-gray-600 w-32 shrink-0">{label}</span>
      <div className="relative flex-1">
        <div className="absolute inset-y-0 left-0 flex items-center pointer-events-none" style={{ width: `${pct}%` }}>
          <div className="h-1.5 w-full bg-[#0B8F72] rounded-l-full" />
        </div>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="relative z-10 w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#0B8F72] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#0B8F72] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer"
        />
      </div>
      <span className="text-xs font-bold text-[#0F2F4A] w-5 text-center tabular-nums">{value}</span>
    </div>
  );
}
