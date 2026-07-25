"use client";

import { useState, useCallback, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import type {
  MaterialityWizardStep,
  ReportingStandard,
  MaterialityApproach,
  IndustryCodeType,
  Activity,
  IndustrySuggestions,
  Assessment,
  StakeholderGroup,
  IRORegisterEntry,
  ScoringEntry,
  FinancialEntry,
  ThresholdConfig,
  SignOff,
} from "@/lib/materiality";
import { WIZARD_STEPS } from "@/lib/materiality";
import ProgressBar from "./widgets/ProgressBar";
import CompanyProfileStep from "./steps/CompanyProfileStep";
import StakeholderStep from "./steps/StakeholderStep";
import IRORegisterStep from "./steps/IRORegisterStep";
import ScoringStep from "./steps/ScoringStep";
import FinancialStep from "./steps/FinancialStep";
import ResultsStep from "./steps/ResultsStep";

type Props = {
  onComplete: () => void;
  onCancel: () => void;
  savedAssessmentsCount: number;
  existingRecord?: Assessment | null;
};

function getNextStep(current: MaterialityWizardStep): MaterialityWizardStep | null {
  const steps = WIZARD_STEPS.map((s) => s.key);
  const idx = steps.indexOf(current);
  if (idx < 0 || idx >= steps.length - 1) return null;
  return steps[idx + 1];
}

function getPrevStep(current: MaterialityWizardStep): MaterialityWizardStep | null {
  const steps = WIZARD_STEPS.map((s) => s.key);
  const idx = steps.indexOf(current);
  if (idx <= 0) return null;
  return steps[idx - 1];
}

function isFirstWizardStep(current: MaterialityWizardStep): boolean {
  return WIZARD_STEPS.map((s) => s.key).indexOf(current) === 0;
}

export default function MaterialityWizard({ onComplete, onCancel, savedAssessmentsCount, existingRecord }: Props) {
  const { company, financialYear } = useCompany();
  const isFrozen = existingRecord?.status === "approved";

  const [currentStep, setCurrentStep] = useState<MaterialityWizardStep>(
    (existingRecord?.lastStep as MaterialityWizardStep) || "COMPANY_PROFILE"
  );
  const [saving, setSaving] = useState(false);

  // Track visited steps for clickable stepper
  const [visitedSteps, setVisitedSteps] = useState<Set<MaterialityWizardStep>>(() => {
    if (existingRecord) {
      return new Set(WIZARD_STEPS.map((s) => s.key));
    }
    return new Set<MaterialityWizardStep>(["COMPANY_PROFILE"]);
  });

  // Step 1 state
  const [geography, setGeography] = useState(existingRecord?.geography ?? "");
  const [standard, setStandard] = useState<ReportingStandard>(existingRecord?.standard ?? "ESRS");
  const [approach, setApproach] = useState<MaterialityApproach>(existingRecord?.approach ?? "DOUBLE");
  const [industryCodeType, setIndustryCodeType] = useState<IndustryCodeType>(existingRecord?.industryCodeType ?? "GICS");
  const [industryCode, setIndustryCode] = useState(existingRecord?.industryCode ?? "");
  const [industryDescription, setIndustryDescription] = useState(existingRecord?.industryDescription ?? "");
  const [activities, setActivities] = useState<Activity[]>(existingRecord?.activities ?? []);
  const [mapping, setMapping] = useState(false);
  const [suggestions, setSuggestions] = useState<IndustrySuggestions | null>(null);
  const [populating, setPopulating] = useState(false);

  // Step 2 state
  const [stakeholders, setStakeholders] = useState<StakeholderGroup[]>(existingRecord?.stakeholders ?? []);

  // Step 3 state
  const [iroEntries, setIroEntries] = useState<IRORegisterEntry[]>(existingRecord?.iroEntries ?? []);

  // Step 4 state
  const [scoringEntries, setScoringEntries] = useState<ScoringEntry[]>(existingRecord?.scoringEntries ?? []);

  // Step 5 state
  const [financialEntries, setFinancialEntries] = useState<FinancialEntry[]>(existingRecord?.financialEntries ?? []);

  // Step 6 state
  const [thresholdConfig, setThresholdConfig] = useState<ThresholdConfig | undefined>(
    existingRecord?.thresholdConfig ?? undefined
  );
  const [signOff, setSignOff] = useState<SignOff | undefined>(
    existingRecord?.signOff ?? undefined
  );

  const [editingId, setEditingId] = useState<string | null>(existingRecord?._id ?? null);

  const handleAutoMapIndustry = useCallback(async () => {
    if (!industryDescription.trim()) return;
    setMapping(true);
    setSuggestions(null);
    try {
      const res = await fetch("/api/industry/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: industryDescription }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert("Mapping failed: " + (data.error || "Unknown error"));
        return;
      }
      if (!data.nace && !data.gics) {
        alert("No matching industry found. Try a more detailed description.");
        return;
      }
      setSuggestions({ nace: data.nace ?? null, gics: data.gics ?? null });
    } catch (err) {
      alert("Mapping failed: " + String(err));
    } finally {
      setMapping(false);
    }
  }, [industryDescription]);

  const handleAutoPopulate = useCallback(async () => {
    if (!industryCode && !industryDescription.trim()) {
      alert("Please enter an industry description or map your industry first.");
      return;
    }
    setPopulating(true);
    try {
      const res = await fetch("/api/materiality/generate-value-chain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          industryCode,
          industryDescription: industryDescription.trim(),
          standard,
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.activities) && data.activities.length > 0) {
        let counter = 0;
        const base = Date.now();
        setActivities(
          data.activities.map((a: { label: string; segment: string }) => ({
            id: `act_${base}_${counter++}`,
            label: a.label,
            segment: a.segment,
            custom: false,
          }))
        );
      } else {
        alert("AI could not generate value chain activities. Please try again.");
      }
    } catch {
      alert("AI service is unavailable. Please try again later.");
    } finally {
      setPopulating(false);
    }
  }, [industryCode, industryDescription, standard]);

  const advanceStep = useCallback(() => {
    const next = getNextStep(currentStep);
    if (next) {
      setVisitedSteps((prev) => new Set([...prev, next]));
      setCurrentStep(next);
    } else {
      onComplete();
    }
  }, [currentStep, onComplete]);

  const goBack = useCallback(() => {
    const prev = getPrevStep(currentStep);
    if (prev) setCurrentStep(prev);
  }, [currentStep]);

  const navigateToStep = useCallback(
    (targetStep: MaterialityWizardStep) => {
      if (targetStep === currentStep) return;

      const targetIndex = WIZARD_STEPS.findIndex((s) => s.key === targetStep);
      const currentIndex = WIZARD_STEPS.findIndex((s) => s.key === currentStep);

      if (targetIndex < currentIndex || visitedSteps.has(targetStep)) {
        setCurrentStep(targetStep);
      } else {
        alert("Please complete the previous steps before navigating here.");
      }
    },
    [currentStep, visitedSteps]
  );

  // Mark current step as visited on mount / step change
  useEffect(() => {
    setVisitedSteps((prev) => {
      if (prev.has(currentStep)) return prev;
      return new Set([...prev, currentStep]);
    });
  }, [currentStep]);

  const isFirst = isFirstWizardStep(currentStep);

  const persistAssessment = useCallback(async (): Promise<boolean> => {
    const userEmail = localStorage.getItem("userEmail") || "";
    const body: Record<string, any> = {
      company,
      userEmail,
      financialYear,
      standard,
      approach,
      geography,
      industryCodeType,
      industryCode: industryCode || "GENERIC",
      industryDescription,
      activities,
      stakeholders,
      iroEntries,
      scoringEntries,
      financialEntries,
      thresholdConfig,
      lastStep: currentStep,
      status: "draft",
    };

    let payload: any;

    if (editingId) {
      payload = { _action: "update", id: editingId, ...body };
    } else {
      payload = body;
    }

    const res = await fetch("/api/materiality", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.success) {
      alert("Save failed: " + (data.message || "Unknown error"));
      return false;
    }
    if (!editingId) {
      setEditingId((data as any).insertedId);
    }
    return true;
  }, [
    company, financialYear, standard, approach, geography,
    industryCodeType, industryCode, industryDescription,
    activities, stakeholders, iroEntries, scoringEntries, financialEntries, thresholdConfig, editingId,
  ]);

  const handleSaveAndContinue = useCallback(async () => {
    if (isFrozen) return;
    if (currentStep === "COMPANY_PROFILE" && activities.length === 0) {
      alert("Please add at least one activity in the Value Chain tab before continuing.");
      return;
    }
    setSaving(true);
    try {
      const ok = await persistAssessment();
      if (ok) advanceStep();
    } finally {
      setSaving(false);
    }
  }, [persistAssessment, advanceStep, currentStep, activities]);

  const handleSaveProgress = useCallback(async () => {
    if (isFrozen) return;
    setSaving(true);
    try {
      const ok = await persistAssessment();
      if (ok) onComplete();
    } finally {
      setSaving(false);
    }
  }, [persistAssessment, onComplete]);

  const handleSignOff = useCallback(async (config?: ThresholdConfig) => {
    if (!editingId) {
      alert("Assessment must be saved before finalising. Please save first.");
      return;
    }
    setSaving(true);
    try {
      const userEmail = localStorage.getItem("userEmail") || "";
      const res = await fetch("/api/materiality", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _action: "signoff",
          id: editingId,
          userEmail,
          thresholdConfig: config ?? thresholdConfig,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        alert("Sign-off failed: " + (data.message || "Unknown error"));
        return;
      }
      setSignOff(data.signOff);
      setThresholdConfig(data.thresholdConfig);
      onComplete();
    } catch (err) {
      alert("Sign-off failed: " + String(err));
    } finally {
      setSaving(false);
    }
  }, [editingId, thresholdConfig, onComplete]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="p-1.5 -ml-1.5 rounded-md text-gray-400 hover:text-[#086b56] hover:bg-[#0B8F72]/25 transition-all duration-200 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-base font-bold text-[#0F2F4A]">
              {editingId ? "Edit Assessment" : "New Assessment"}
            </h1>
            <p className="text-[11px] text-gray-500">
              2026 &middot; {standard}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleSaveProgress}
            disabled={saving || isFrozen}
            className="bg-[#0B8F72] text-white rounded-lg px-3 py-1.5 text-xs font-medium hover:bg-[#0B8F72]/90 disabled:opacity-50 transition-colors"
          >
            {saving ? "Saving..." : "Save Progress"}
          </button>
        </div>
      </div>

      {/* Lock Banner */}
      {isFrozen && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center gap-3">
          <svg className="w-5 h-5 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <div>
            <p className="text-xs font-medium text-amber-800">Assessment Approved &amp; Locked</p>
            <p className="text-[11px] text-amber-600">This assessment has been finalised. Editing is disabled.</p>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      <ProgressBar currentStep={currentStep} visitedSteps={visitedSteps} onStepClick={navigateToStep} />

      {/* Editable steps — pointer-events blocked when frozen */}
      <div className={isFrozen && currentStep !== "RESULTS" ? "relative pointer-events-none opacity-60" : ""}>
        {isFrozen && currentStep !== "RESULTS" && (
          <div className="absolute inset-0 z-10 cursor-not-allowed" />
        )}

        {/* Step 1 */}
        {currentStep === "COMPANY_PROFILE" && (
          <CompanyProfileStep
            company={company}
            financialYear={financialYear}
            geography={geography}
            onGeographyChange={setGeography}
            standard={standard}
            onStandardChange={setStandard}
            approach={approach}
            onApproachChange={setApproach}
            industryCodeType={industryCodeType}
            onIndustryCodeTypeChange={setIndustryCodeType}
            industryCode={industryCode}
            onIndustryCodeChange={setIndustryCode}
            industryDescription={industryDescription}
            onIndustryDescriptionChange={setIndustryDescription}
            activities={activities}
            onActivitiesChange={setActivities}
            onAutoMapIndustry={handleAutoMapIndustry}
            mapping={mapping}
            suggestions={suggestions}
            onAutoPopulate={handleAutoPopulate}
            populating={populating}
            onContinue={handleSaveAndContinue}
            onBack={goBack}
            isFirstStep={isFirst}
          />
        )}

      {/* Step 2 */}
      {currentStep === "STAKEHOLDERS" && (
        <StakeholderStep
          assessmentId={editingId || ""}
          stakeholders={stakeholders}
          onStakeholdersChange={setStakeholders}
          onContinue={handleSaveAndContinue}
          onBack={goBack}
          isFirstStep={isFirst}
          onSave={persistAssessment}
        />
      )}

        {/* Step 3 */}
        {currentStep === "IRO_REGISTER" && (
          <IRORegisterStep
            assessmentId={editingId || ""}
            activities={activities}
            stakeholders={stakeholders}
            iroEntries={iroEntries}
            onIroEntriesChange={setIroEntries}
            onContinue={handleSaveAndContinue}
            onBack={goBack}
            isFirstStep={isFirst}
            standard={standard}
          />
        )}

        {/* Step 4 */}
        {currentStep === "SCORING" && (
          <ScoringStep
            assessmentId={editingId || ""}
            activities={activities}
            stakeholders={stakeholders}
            iroEntries={iroEntries}
            scoringEntries={scoringEntries}
            onScoringEntriesChange={setScoringEntries}
            onContinue={handleSaveAndContinue}
            onBack={goBack}
            isFirstStep={isFirst}
          />
        )}

        {/* Step 5 */}
        {currentStep === "FINANCIAL" && (
          <FinancialStep
            approach={approach}
            iroEntries={iroEntries}
            financialEntries={financialEntries}
            onFinancialEntriesChange={setFinancialEntries}
            onContinue={handleSaveAndContinue}
            onBack={goBack}
            isFirstStep={isFirst}
          />
        )}
      </div>

      {/* Step 6 — always interactive (read-only view + sign-off controls) */}
      {currentStep === "RESULTS" && (
        <ResultsStep
          assessmentId={editingId || ""}
          userEmail={typeof window !== "undefined" ? (localStorage.getItem("userEmail") || "") : ""}
          company={company}
          standard={standard}
          approach={approach}
          iroEntries={iroEntries}
          createdAt={existingRecord?.createdAt ? new Date(existingRecord.createdAt).toISOString() : undefined}
          scoringEntries={scoringEntries}
          thresholdConfig={thresholdConfig}
          signOff={signOff}
          onThresholdChange={setThresholdConfig}
          onSignOff={handleSignOff}
          saving={saving}
        />
      )}

      {/* Stub for unexpected steps */}
      {currentStep !== "COMPANY_PROFILE" && currentStep !== "STAKEHOLDERS" && currentStep !== "IRO_REGISTER" && currentStep !== "SCORING" && currentStep !== "FINANCIAL" && currentStep !== "RESULTS" && (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
          <p className="text-gray-500">Step {currentStep} — Coming soon</p>
        </div>
      )}
    </div>
  );
}
