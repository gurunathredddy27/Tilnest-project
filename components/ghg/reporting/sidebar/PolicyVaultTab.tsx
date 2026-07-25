"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Upload, Trash2, FileText, CheckCircle2, XCircle } from "lucide-react";
import { PolicyVaultDocument, AggregatedData } from "@/lib/ghg/reporting";

type PolicyVaultTabProps = {
  company: string;
  sectionId: string;
  syncData: AggregatedData | null;
  currentContent: string;
  onRewriteWithPolicy: (rewritten: string) => void;
};

type GapItem = { label: string; check: (content: string, chunks: string[], syncData: AggregatedData | null) => boolean };

const GAP_CHECKLISTS: Record<string, GapItem[]> = {
  governance: [
    { label: "Board oversight described", check: (c, ch) => /board|director|govern|oversight|committee/i.test(c + ch.join(" ")) },
    { label: "Management role defined", check: (c, ch) => /management|executive|ceo|cfo|officer|responsible/i.test(c + ch.join(" ")) },
    { label: "Climate responsibilities assigned", check: (c, ch) => /responsib|accountab|assign|role|duty/i.test(c + ch.join(" ")) },
    { label: "Escalation process documented", check: (c, ch) => /escalat|report|briefing|inform|regular/i.test(c + ch.join(" ")) },
    { label: "Board skills/expertise noted", check: (c, ch) => /expert|skill|train|qualif|experienc|competenc/i.test(c + ch.join(" ")) },
  ],
  strategy: [
    { label: "Time horizons defined", check: (c, ch) => /horizon|short.?term|medium.?term|long.?term|20[23]\d|20[45]\d/i.test(c + ch.join(" ")) },
    { label: "Transition plan articulated", check: (c, ch) => /transition|decarbon|net.?zero|pathway|plan|roadmap/i.test(c + ch.join(" ")) },
    { label: "Scenario analysis described", check: (c, ch) => /scenario|model|pathway|1\.5.?°?C|2.?°?C|ngfs|rcp/i.test(c + ch.join(" ")) },
    { label: "Financial impact quantified", check: (c, ch, s) => s !== null && s.ghg.grandTotal > 0 },
    { label: "Resilience measures outlined", check: (c, ch) => /resili|adapt|withstand|robust|continuity/i.test(c + ch.join(" ")) },
  ],
  risk_management: [
    { label: "Risk identification process documented", check: (c, ch) => /identif|assess|evaluat|process|method/i.test(c + ch.join(" ")) },
    { label: "Risk assessment criteria defined", check: (c, ch) => /criteria|threshold|likelihood|severity|material/i.test(c + ch.join(" ")) },
    { label: "Integration with enterprise risk noted", check: (c, ch) => /enterprise|erm|integrated|framework|register/i.test(c + ch.join(" ")) },
    { label: "Prioritization methodology described", check: (c, ch) => /priorit|rank|matrix|heat|rating/i.test(c + ch.join(" ")) },
    { label: "Monitoring and review cadence set", check: (c, ch) => /monitor|review|cadence|quarterly|annual|regular/i.test(c + ch.join(" ")) },
  ],
  metrics_targets: [
    { label: "GHG emissions disclosed (Scope 1, 2, 3)", check: (c, ch, s) => s !== null && s.ghg.grandTotal > 0 },
    { label: "Targets and timelines specified", check: (c, ch) => /target|goal|aim|by 20\d\d|reduction.*%/i.test(c + ch.join(" ")) },
    { label: "Performance vs targets tracked", check: (c, ch) => /track|perform|progress|monitor|measure|vs|versus/i.test(c + ch.join(" ")) },
    { label: "Industry-specific metrics included", check: (c, ch) => /intensity|per unit|per tonne|per hectare|sector/i.test(c + ch.join(" ")) },
    { label: "External verification status noted", check: (c, ch) => /verif|assur|audit|third.?party|independent|big 4/i.test(c + ch.join(" ")) },
  ],
};

function getSectionCategory(sectionId: string): string {
  if (sectionId.includes("governance")) return "governance";
  if (sectionId.includes("strategy")) return "strategy";
  if (sectionId.includes("risk")) return "risk_management";
  return "metrics_targets";
}

export default function PolicyVaultTab({
  company,
  sectionId,
  syncData,
  currentContent,
  onRewriteWithPolicy,
}: PolicyVaultTabProps) {
  const [documents, setDocuments] = useState<PolicyVaultDocument[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocuments = useCallback(async () => {
    const params = new URLSearchParams({ company });
    const res = await fetch(`/api/ghg/reporting/policy-vault?${params}`);
    if (res.ok) {
      const data = await res.json();
      setDocuments(data.records ?? []);
    }
  }, [company]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleFileUpload = useCallback(
    async (file: File) => {
      setUploading(true);
      try {
        const text = await file.text();
        await fetch("/api/ghg/reporting/policy-vault", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company,
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
            textContent: text,
          }),
        });
        await fetchDocuments();
      } finally {
        setUploading(false);
      }
    },
    [company, fetchDocuments]
  );

  const handleDelete = useCallback(
    async (docId: string) => {
      await fetch(`/api/ghg/reporting/policy-vault?id=${docId}`, {
        method: "DELETE",
      });
      await fetchDocuments();
    },
    [fetchDocuments]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFileUpload(file);
    },
    [handleFileUpload]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFileUpload(file);
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [handleFileUpload]
  );

  const handleDraftWithPolicy = useCallback(async () => {
    if (documents.length === 0) return;
    setRewriting(true);
    try {
      const allChunks = documents.flatMap((d) =>
        Array.isArray(d.chunks)
          ? d.chunks.map((c: any) => (typeof c === "string" ? c : c.text || ""))
          : []
      );
      const policyText = allChunks.join("\n\n");

      let sectionContext = "";
      if (syncData) {
        sectionContext = `Company: ${company}. Total emissions: ${syncData.ghg.grandTotal.toFixed(2)} tCO₂e (Scope 1: ${syncData.ghg.scope1Total.toFixed(2)}, Scope 2: ${syncData.ghg.scope2Total.toFixed(2)}, Scope 3: ${syncData.ghg.scope3Total.toFixed(2)}). Transition risks: ${syncData.scenario.transitionRisks.length}. Opportunities: ${syncData.scenario.opportunities.length}.`;
      }

      const res = await fetch("/api/ghg/reporting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _action: "policy-rewrite",
          company,
          sectionId,
          policyText: policyText.slice(0, 3000),
          sectionContext,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data?.content) {
          onRewriteWithPolicy(json.data.content);
        }
      }
    } finally {
      setRewriting(false);
    }
  }, [documents, syncData, company, sectionId, onRewriteWithPolicy]);

  const category = getSectionCategory(sectionId);
  const checklist = GAP_CHECKLISTS[category] ?? GAP_CHECKLISTS.metrics_targets;

  const allChunks = documents.flatMap((d) =>
    Array.isArray(d.chunks)
      ? d.chunks.map((c: any) => (typeof c === "string" ? c : c.text || ""))
      : []
  );
  const vaultText = allChunks.join(" ");

  return (
    <div className="p-4 space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
          dragOver
            ? "border-[#009879] bg-[#009879]/5"
            : "border-gray-200 hover:border-gray-300 bg-gray-50"
        }`}
      >
        <Upload className="w-6 h-6 text-gray-400 mb-2" />
        <span className="text-xs text-gray-500 text-center">
          {uploading ? "Uploading..." : "Drop policy document here"}
        </span>
        <span className="text-[10px] text-gray-400 mt-1">
          Accepts .pdf, .doc, .txt
        </span>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.txt"
          className="hidden"
          onChange={handleFileInput}
        />
      </div>

      {documents.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Uploaded Documents ({documents.length})
          </h4>
          {documents.map((doc) => (
            <div
              key={doc._id}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-700 truncate">
                    {doc.fileName}
                  </p>
                  <p className="text-[10px] text-gray-400">
                    {new Date(doc.uploadedAt).toLocaleDateString()} ·{" "}
                    {doc.chunks.length} chunks
                  </p>
                </div>
              </div>
              <button
                onClick={() => doc._id && handleDelete(doc._id)}
                className="p-1 rounded hover:bg-gray-200 text-gray-400 hover:text-red-500 transition-colors shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Gap Analysis — {sectionId.split("_").pop()}
        </h4>
        <p className="text-[10px] text-gray-400">
          Checks content of uploaded policy docs + current canvas draft against required disclosures.
        </p>
        <div className="space-y-1.5">
          {checklist.map((item, i) => {
            const passes = item.check(currentContent, allChunks, syncData);
            return (
              <div
                key={i}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                  passes ? "bg-green-50" : "bg-red-50"
                }`}
              >
                {passes ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                )}
                <span className={`text-xs ${passes ? "text-green-700" : "text-red-600"}`}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <button
        onClick={handleDraftWithPolicy}
        disabled={documents.length === 0 || rewriting}
        className="w-full py-2.5 text-xs font-semibold text-[#009879] border border-[#009879] rounded-lg
          hover:bg-[#009879]/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {rewriting ? "Rewriting with policy..." : "Draft with Internal Policy"}
      </button>
    </div>
  );
}
