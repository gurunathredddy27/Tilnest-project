"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useCompany } from "@/context/CompanyContext";
import {
  ReportingFramework,
  ReportingDocument,
  ReportSection,
  AggregatedData,
  DynamicVariable,
} from "@/lib/ghg/reporting";
import { FRAMEWORK_SECTIONS, FRAMEWORK_LABELS } from "@/lib/ghg/reporting";
import ReportLanding from "./ReportLanding";
import SetupModal from "./setup-modal/SetupModal";
import HeaderBar from "./HeaderBar";
import SectionNav from "./smart-canvas/SectionNav";
import SmartCanvas from "./smart-canvas/SmartCanvas";
import IntelligenceSidebar from "./sidebar/IntelligenceSidebar";

type View = "landing" | "setup" | "editor";

export default function ReportingDashboard() {
  const { company, financialYear } = useCompany();
  const router = useRouter();
  const [view, setView] = useState<View>("landing");
  const [framework, setFramework] = useState<ReportingFramework | null>(null);
  const [activeSection, setActiveSection] = useState<string>("");
  const [report, setReport] = useState<ReportingDocument | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [syncData, setSyncData] = useState<AggregatedData | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoDraftedRef = useRef<Set<string>>(new Set());
  const reportLoadedRef = useRef(false);

  useEffect(() => {
    if (!company || !financialYear) return;
    const cacheKey = `report_framework_${company}_${financialYear}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const fw = cached as ReportingFramework;
      setFramework(fw);
      setLoadingExisting(false);
      return;
    }
    const params = new URLSearchParams({ company, financialYear });
    fetch(`/api/ghg/reporting?${params}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.record?.framework) {
          const fw = json.record.framework as ReportingFramework;
          setFramework(fw);
          localStorage.setItem(cacheKey, fw);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingExisting(false));
  }, [company, financialYear]);

  const fetchReport = useCallback(
    async (fw: ReportingFramework) => {
      const params = new URLSearchParams({
        company,
        financialYear,
        framework: fw,
      });
      const res = await fetch(`/api/ghg/reporting?${params}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.record) {
          setReport(json.record);
          if (json.record.sections?.length > 0) {
            setActiveSection(json.record.sections[0].sectionId);
          }
          return;
        }
      }
      const sections: ReportSection[] = FRAMEWORK_SECTIONS[fw].map(
        (s, i) => ({
          sectionId: s.id,
          title: s.title,
          order: i,
          content: "",
          variables: [],
          status: "empty" as const,
        })
      );
      const newReport: ReportingDocument = {
        company,
        financialYear,
        framework: fw,
        sections,
        status: "draft",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setReport(newReport);
      if (sections.length > 0) {
        setActiveSection(sections[0].sectionId);
      }
    },
    [company, financialYear]
  );

  const fetchSyncData = useCallback(
    async (fw?: ReportingFramework) => {
      const effectiveFw = fw || framework;
      const res = await fetch("/api/ghg/reporting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          financialYear,
          framework: effectiveFw,
          _action: "aggregate",
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setSyncData(json.data);
        }
      }
    },
    [company, financialYear, framework]
  );

  useEffect(() => {
    if (!framework || loadingExisting || reportLoadedRef.current) return;
    reportLoadedRef.current = true;
    setView("editor");
    fetchReport(framework);
    fetchSyncData(framework);
  }, [framework, loadingExisting, fetchReport, fetchSyncData]);

  const handleFrameworkComplete = useCallback(
    async (fw: ReportingFramework) => {
      setFramework(fw);
      const cacheKey = `report_framework_${company}_${financialYear}`;
      localStorage.setItem(cacheKey, fw);
    },
    [company, financialYear]
  );

  const handleSelectReport = useCallback(
    (doc: ReportingDocument) => {
      if (doc.framework) {
        setFramework(doc.framework);
        const cacheKey = `report_framework_${company}_${financialYear}`;
        localStorage.setItem(cacheKey, doc.framework);
      }
    },
    [company, financialYear]
  );

  const handleChangeFramework = useCallback(() => {
    const cacheKey = `report_framework_${company}_${financialYear}`;
    localStorage.removeItem(cacheKey);
    setFramework(null);
    setReport(null);
    setSyncData(null);
    autoDraftedRef.current.clear();
    reportLoadedRef.current = false;
    setView("setup");
  }, [company, financialYear]);

  const handleBackToLanding = useCallback(() => {
    setView("landing");
    setFramework(null);
    setReport(null);
    setSyncData(null);
    autoDraftedRef.current.clear();
    reportLoadedRef.current = false;
  }, []);

  const generateVariables = useCallback(
    (sectionId: string): DynamicVariable[] => {
      if (!syncData) return [];
      const vars: DynamicVariable[] = [];
      const now = new Date().toISOString();

      if (sectionId.includes("metric") || sectionId.includes("target")) {
        vars.push(
          { tag: "scope1", label: "Scope 1", value: syncData.ghg.scope1Total.toFixed(2), unit: "tCO₂e", source: "ghg_scope1", lastUpdated: now },
          { tag: "scope2", label: "Scope 2", value: syncData.ghg.scope2Total.toFixed(2), unit: "tCO₂e", source: "ghg_scope2", lastUpdated: now },
          { tag: "scope3", label: "Scope 3", value: syncData.ghg.scope3Total.toFixed(2), unit: "tCO₂e", source: "ghg_scope3", lastUpdated: now },
          { tag: "grandTotal", label: "Total Emissions", value: syncData.ghg.grandTotal.toFixed(2), unit: "tCO₂e", source: "ghg_total", lastUpdated: now }
        );
      }
      if (sectionId.includes("strategy") || sectionId.includes("risk")) {
        vars.push(
          { tag: "riskCount", label: "Transition Risks", value: syncData.scenario.transitionRisks.length, unit: "", source: "transition_risk", lastUpdated: now },
          { tag: "totalRisk", label: "Total Risk Impact", value: `$${(syncData.scenario.totalRisk / 1000000).toFixed(1)}M`, unit: "", source: "scenario_risk", lastUpdated: now }
        );
      }
      if (sectionId.includes("strategy") || sectionId.includes("opportunit")) {
        vars.push(
          { tag: "oppCount", label: "Opportunities", value: syncData.scenario.opportunities.length, unit: "", source: "scenario_opportunity", lastUpdated: now },
          { tag: "totalOppValue", label: "Total Opp. Value", value: `$${(syncData.scenario.totalOpportunity / 1000000).toFixed(1)}M`, unit: "", source: "scenario_opportunity", lastUpdated: now }
        );
      }
      return vars;
    },
    [syncData]
  );

  const fetchAiDraft = useCallback(
    async (sectionId: string) => {
      if (!report || !framework || !syncData) return;
      const res = await fetch("/api/ghg/reporting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _action: "ai-draft",
          company,
          financialYear,
          framework,
          sectionId,
          aggregatedData: syncData,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data?.content) {
          const variables = generateVariables(sectionId);
          setReport((prev) => {
            if (!prev) return prev;
            const sections = prev.sections.map((s) =>
              s.sectionId === sectionId
                ? { ...s, content: json.data.content, variables, status: "ai_draft" as const }
                : s
            );
            return { ...prev, sections, updatedAt: new Date() };
          });
        }
      }
    },
    [report, framework, syncData, company, financialYear, generateVariables]
  );

  useEffect(() => {
    if (!report || !syncData || !activeSection) return;
    if (autoDraftedRef.current.has(activeSection)) return;
    const section = report.sections.find((s) => s.sectionId === activeSection);
    if (section && section.status === "empty" && !section.content) {
      autoDraftedRef.current.add(activeSection);
      fetchAiDraft(activeSection);
    }
  }, [report, syncData, activeSection, fetchAiDraft]);

  useEffect(() => {
    if (report && saveTimer.current) {
      clearTimeout(saveTimer.current);
    }
    if (!report || !framework) return;

    saveTimer.current = setTimeout(async () => {
      setIsSaving(true);
      try {
        await fetch("/api/ghg/reporting", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...report,
            _action: "save",
          }),
        });
        setLastSaved(new Date());
      } finally {
        setIsSaving(false);
      }
    }, 2000);

    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
    };
  }, [report, framework]);

  const handleSectionUpdate = useCallback(
    (sectionId: string, content: string) => {
      if (!report) return;
      setReport((prev) => {
        if (!prev) return prev;
        const sections = prev.sections.map((s) =>
          s.sectionId === sectionId
            ? {
                ...s,
                content,
                status: s.status === "empty" || s.status === "ai_draft" ? ("edited" as const) : s.status,
                lastEditedAt: new Date().toISOString(),
              }
            : s
        );
        return { ...prev, sections, updatedAt: new Date() };
      });
    },
    [report]
  );

  const handleVariableInsert = useCallback(
    (sectionId: string, tag: string) => {
      if (!report) return;
      const section = report.sections.find((s) => s.sectionId === sectionId);
      if (!section) return;
      const variable = section.variables.find((v) => v.tag === tag);
      if (!variable) return;
      const html = `<span class="variable-tag" data-variable="${tag}" contenteditable="false">` +
        `${variable.label}: ${variable.value}${variable.unit ? " " + variable.unit : ""}` +
        `</span>&nbsp;`;
      const newContent = section.content + html;
      handleSectionUpdate(sectionId, newContent);
    },
    [report, handleSectionUpdate]
  );

  const handleExport = useCallback(
    async (format: string) => {
      if (!report) return;

      if (format === "csv") {
        const rows: string[] = ["Section,Status,Content"];
        for (const s of report.sections) {
          const clean = s.content.replace(/<[^>]*>/g, "").replace(/"/g, '""');
          rows.push(`"${s.title}","${s.status}","${clean}"`);
        }
        const blob = new Blob([rows.join("\n")], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${report.framework}_${report.financialYear}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }

      if (format === "word") {
        let html = `<html><head><meta charset="utf-8"><title>${report.framework} Report — ${report.financialYear}</title>`;
        html += `<style>body{font-family:Arial,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;color:#1a1a1a;line-height:1.6}`;
        html += `h1{font-size:24px;border-bottom:2px solid #009879;padding-bottom:8px}`;
        html += `h2{font-size:18px;color:#009879;margin-top:32px}`;
        html += `.tag{background:#f0fdf4;border:1px solid #009879;border-radius:4px;padding:2px 6px;font-size:12px;color:#009879}</style></head><body>`;
        html += `<h1>${report.framework} — Sustainability Report</h1>`;
        html += `<p><strong>Company:</strong> ${report.company} | <strong>Period:</strong> ${report.financialYear} | <strong>Status:</strong> ${report.status}</p>`;
        for (const s of report.sections) {
          html += `<h2>${s.title}</h2>`;
          const content = s.content.replace(
            /data-variable="[^"]*"[^>]*>([^<]+)<\/span>/g,
            '<span class="tag">$1</span>'
          );
          html += `<div>${content || "<em>Not yet drafted</em>"}</div>`;
        }
        html += `</body></html>`;
        const blob = new Blob([html], { type: "application/msword" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${report.framework}_${report.financialYear}.doc`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }

      if (format === "pdf") {
        const companyName = report.company || "Company";
        const period = report.financialYear || "FY2026";
        const fwLabel = FRAMEWORK_LABELS[report.framework];

        const completedCount = report.sections.filter((s) => s.status !== "empty").length;
        const totalSections = report.sections.length;
        const ghgSection = syncData;

        const printWindow = window.open("", "_blank");
        if (!printWindow) return;
        printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${fwLabel} — Executive Summary — ${companyName} — ${period}</title>
<style>
  @page {
    size: A4;
    margin: 2cm 2.5cm;
  }
  @page :first {
    @top-left { content: none; }
    @top-right { content: none; }
  }
  * { box-sizing: border-box; }
  body {
    font-family: 'Segoe UI', Arial, sans-serif;
    color: #1a1a1a;
    line-height: 1.7;
    font-size: 11pt;
  }
  .cover-page {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    height: 100vh;
    text-align: center;
    page-break-after: always;
  }
  .cover-page h1 {
    font-size: 28pt;
    color: #009879;
    margin-bottom: 8px;
    letter-spacing: -0.5px;
  }
  .cover-page .subtitle {
    font-size: 14pt;
    color: #4a5568;
    margin-bottom: 32px;
  }
  .cover-page .meta {
    font-size: 10pt;
    color: #718096;
    border-top: 2px solid #009879;
    padding-top: 16px;
    width: 60%;
  }
  .page-break { page-break-before: always; }
  h2 {
    font-size: 16pt;
    color: #009879;
    margin-top: 28px;
    margin-bottom: 12px;
    padding-bottom: 6px;
    border-bottom: 1px solid #e2e8f0;
  }
  h3 { font-size: 13pt; color: #2d3748; margin-top: 20px; }
  p { margin: 8px 0; }
  .tag {
    display: inline-block;
    background: #f0fdf4;
    border: 1px solid #009879;
    border-radius: 3px;
    padding: 1px 5px;
    font-size: 9pt;
    color: #009879;
  }
  .status-badge {
    display: inline-block;
    font-size: 8pt;
    padding: 2px 8px;
    border-radius: 10px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .status-empty { background: #edf2f7; color: #718096; }
  .status-ai_draft { background: #dbeafe; color: #1d4ed8; }
  .status-edited { background: #d1fae5; color: #059669; }
  .status-approved { background: #a7f3d0; color: #047857; }
  .summary-cards {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    margin: 16px 0;
  }
  .summary-card {
    flex: 1;
    min-width: 140px;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 12px 16px;
    background: #f7fafc;
  }
  .summary-card .label {
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #718096;
  }
  .summary-card .value {
    font-size: 16pt;
    font-weight: 700;
    color: #1a202c;
    margin-top: 4px;
  }
  .summary-card .value.green { color: #009879; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #e2e8f0; }
  th { font-size: 9pt; text-transform: uppercase; letter-spacing: 0.5px; color: #718096; }
  td { font-size: 10pt; }
  .section-status { font-size: 9pt; }
  .footer-note {
    margin-top: 24px;
    padding-top: 12px;
    border-top: 1px solid #e2e8f0;
    font-size: 8pt;
    color: #a0aec0;
    text-align: center;
  }
  @media print {
    html, body { height: auto; }
    .cover-page { height: 100vh; }
  }
</style>
</head>
<body>

<div class="cover-page">
  <h1>Executive Summary</h1>
  <p class="subtitle">${fwLabel}</p>
  <div class="meta">
    <p><strong>${companyName}</strong></p>
    <p>Reporting Period: ${period}</p>
    <p>Status: ${report.status.toUpperCase()}</p>
    <p>Drafted: ${completedCount}/${totalSections} sections</p>
  </div>
</div>

<div class="page-break"></div>
<h2>Report Summary</h2>
<div class="summary-cards">
  <div class="summary-card">
    <div class="label">Sections</div>
    <div class="value">${totalSections}</div>
  </div>
  <div class="summary-card">
    <div class="label">Completed</div>
    <div class="value">${completedCount}</div>
  </div>
  <div class="summary-card">
    <div class="label">Framework</div>
    <div class="value green">${report.framework}</div>
  </div>
  <div class="summary-card">
    <div class="label">Status</div>
    <div class="value green">${report.status}</div>
  </div>
</div>

${ghgSection ? `
<h3>Emissions Overview</h3>
<div class="summary-cards">
  <div class="summary-card">
    <div class="label">Scope 1</div>
    <div class="value">${ghgSection.ghg.scope1Total.toFixed(1)}</div>
  </div>
  <div class="summary-card">
    <div class="label">Scope 2</div>
    <div class="value">${ghgSection.ghg.scope2Total.toFixed(1)}</div>
  </div>
  <div class="summary-card">
    <div class="label">Scope 3</div>
    <div class="value">${ghgSection.ghg.scope3Total.toFixed(1)}</div>
  </div>
  <div class="summary-card">
    <div class="label">Total tCO₂e</div>
    <div class="value green">${ghgSection.ghg.grandTotal.toFixed(1)}</div>
  </div>
</div>

<h3>Scenario Analysis</h3>
<div class="summary-cards">
  <div class="summary-card">
    <div class="label">Transition Risks</div>
    <div class="value">${ghgSection.scenario.transitionRisks.length}</div>
  </div>
  <div class="summary-card">
    <div class="label">Physical Risks</div>
    <div class="value">${ghgSection.scenario.physicalRisks.length}</div>
  </div>
  <div class="summary-card">
    <div class="label">Opportunities</div>
    <div class="value">${ghgSection.scenario.opportunities.length}</div>
  </div>
  <div class="summary-card">
    <div class="label">Total Risk Value</div>
    <div class="value green">$${(ghgSection.scenario.totalRisk / 1000000).toFixed(1)}M</div>
  </div>
</div>
` : ""}

<h3>Section Status</h3>
<table>
  <thead><tr><th>Section</th><th>Status</th><th>Last Edited</th></tr></thead>
  <tbody>
    ${report.sections.map((s) => `
      <tr>
        <td>${s.title}</td>
        <td><span class="status-badge status-${s.status}">${s.status.replace("_", " ")}</span></td>
        <td>${s.lastEditedAt ? new Date(s.lastEditedAt).toLocaleDateString() : "—"}</td>
      </tr>
    `).join("")}
  </tbody>
</table>

${report.sections.map((s) => `
<div class="page-break"></div>
<h2>${s.title}</h2>
<p style="margin-bottom:12px;">
  <span class="status-badge status-${s.status}">${s.status.replace("_", " ")}</span>
</p>
<div>
  ${s.content
    ? s.content.replace(
        /data-variable="[^"]*"[^>]*>([^<]+)<\/span>/g,
        '<span class="tag">$1</span>'
      )
    : "<em>Not yet drafted.</em>"}
</div>
`).join("")}

<div class="page-break"></div>
<div style="text-align:center;padding-top:120px;">
  <p style="font-size:10pt;color:#718096;">Generated by Tilnest Sustainability Platform</p>
  <p style="font-size:9pt;color:#a0aec0;margin-top:4px;">${new Date().toLocaleDateString("en-AU", { year: "numeric", month: "long", day: "numeric" })}</p>
</div>

</body>
</html>
`);
        printWindow.document.close();
        setTimeout(() => {
          printWindow.print();
          setTimeout(() => printWindow.close(), 1000);
        }, 500);
        return;
      }
    },
    [report]
  );

  if (view === "landing") {
    if (loadingExisting) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-sm text-gray-500">Loading...</div>
        </div>
      );
    }
    return (
      <ReportLanding
        company={company}
        financialYear={financialYear}
        onCreateNew={() => setView("setup")}
        onSelectReport={handleSelectReport}
      />
    );
  }

  if (view === "setup") {
    return (
      <SetupModal
        onComplete={handleFrameworkComplete}
        onCancel={() => setView("landing")}
      />
    );
  }

  const sections = report?.sections ?? [];
  const activeSectionData = sections.find(
    (s) => s.sectionId === activeSection
  );
  const frameworkSections = FRAMEWORK_SECTIONS[framework!] ?? [];

  const sectionStatuses: Record<string, ReportSection["status"]> = {};
  for (const s of sections) {
    sectionStatuses[s.sectionId] = s.status;
  }

  return (
    <div className="flex flex-col h-full">
      <HeaderBar
        framework={framework!}
        status={report?.status ?? "draft"}
        isSaving={isSaving}
        lastSaved={lastSaved}
        onExport={handleExport}
        onBack={handleBackToLanding}
        onChangeFramework={handleChangeFramework}
      />
      <SectionNav
        sections={frameworkSections}
        activeSection={activeSection}
        sectionStatuses={sectionStatuses}
        onSelect={setActiveSection}
      />
      <div className="flex flex-1 overflow-hidden">
        <div className="w-[65%] border-r border-gray-200 overflow-y-auto">
          {activeSectionData && (
            <SmartCanvas
              content={activeSectionData.content}
              variables={activeSectionData.variables}
              onUpdate={(c) => handleSectionUpdate(activeSection, c)}
              onVariableInsert={(tag) =>
                handleVariableInsert(activeSection, tag)
              }
            />
          )}
        </div>
        <div className="w-[35%] overflow-y-auto">
          <IntelligenceSidebar
            framework={framework!}
            sectionId={activeSection}
            company={company}
            syncData={syncData}
            currentContent={activeSectionData?.content ?? ""}
            onInsertInspiration={(content) => {
              if (activeSectionData) {
                handleSectionUpdate(activeSection, activeSectionData.content + content);
              }
            }}
            onRewriteWithPolicy={(rewritten) => {
              if (rewritten) {
                handleSectionUpdate(activeSection, rewritten);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
