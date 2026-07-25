"use client";

import { useState, useEffect, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import { buildEfMetadata } from "@/lib/ghg/ef-metadata";
import type { EfMetadata } from "@/lib/ghg/ef-metadata";
import { calculateSoldProduct } from "@/lib/ghg/soldProductsEngine";
import EmissionFactorBlock from "../shared/EmissionFactorBlock";
import LiveCalcPreview from "../shared/LiveCalcPreview";
import GatewayFooter from "../shared/GatewayFooter";
import ProductClassificationWizard, {
  type ClassificationData,
} from "./ProductClassificationWizard";
import Category10Form from "./Category10Form";
import Category11Form from "./Category11Form";
import Category12Form from "./Category12Form";
import type { Cat10Input, Cat11Input, Cat12Input } from "@/lib/ghg/soldProductsEngine";

type Props = {
  onComplete: () => void;
  onCancel: () => void;
  onClose?: () => void;
  onSaved?: () => void;
  editRecord?: any | null;
  defaultFinancialYear?: string;
};

export default function SoldProductsGateway({ onComplete, onCancel, onClose, onSaved, editRecord, defaultFinancialYear }: Props) {
  const { company } = useCompany();
  const isEditing = !!editRecord;
  const [step, setStep] = useState<"wizard" | "forms" | "result">(isEditing ? "forms" : "wizard");
  const [classification, setClassification] = useState<ClassificationData | null>(null);
  const [productName, setProductName] = useState("");
  const [productId, setProductId] = useState("");
  const [financialYear, setFinancialYear] = useState(defaultFinancialYear || "FY2026");

  const [cat10, setCat10] = useState<Cat10Input | null>(null);
  const [cat11, setCat11] = useState<Cat11Input | null>(null);
  const [cat12, setCat12] = useState<Cat12Input | null>(null);

  const [result, setResult] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const [efMetadata, setEfMetadata] = useState<EfMetadata>(buildEfMetadata({}));
  const [draftId, setDraftId] = useState<string | null>(null);
  const [resumeWizardStep, setResumeWizardStep] = useState<number | null>(null);

  const efOverrides = useMemo(() => {
    if (efMetadata.efValue > 0 && efMetadata.efCategory) {
      return { [efMetadata.efCategory]: efMetadata.efValue };
    }
    return undefined;
  }, [efMetadata]);

  // ─── Pre-populate from editRecord ────────────────
  useEffect(() => {
    if (!editRecord) return;
    const snap = editRecord.inputSnapshot || editRecord;
    setProductName(snap.productName || editRecord.productName || "");
    setProductId(snap.productId || editRecord.productId || "");
    setFinancialYear(snap.financialYear || editRecord.financialYear || "FY2026");
    setClassification(snap.classification || editRecord.classification || null);
    setCat10(snap.cat10 || editRecord.cat10Input || null);
    setCat11(snap.cat11 || editRecord.cat11Input || null);
    setCat12(snap.cat12 || editRecord.cat12Input || null);
    const persistedEf = editRecord.efMetadata;
    if (persistedEf) {
      setEfMetadata(buildEfMetadata(persistedEf));
    }
  }, [editRecord]);

  // ─── Live preview ────────────────────────────────
  const previewInput = useMemo(() => {
    if (!classification) return null;
    return {
      classification,
      cat10: cat10 || undefined,
      cat11: cat11 || undefined,
      cat12: cat12 || undefined,
      efOverrides,
    };
  }, [classification, cat10, cat11, cat12, efOverrides]);

  const [previewResult, setPreviewResult] = useState<any>(null);

  useEffect(() => {
    if (!previewInput) { setPreviewResult(null); return; }
    let cancelled = false;
    calculateSoldProduct(previewInput).then((res) => {
      if (!cancelled) setPreviewResult(res);
    }).catch(() => {
      if (!cancelled) setPreviewResult(null);
    });
    return () => { cancelled = true; };
  }, [previewInput]);

  const previewFormula = useMemo(() => {
    if (!classification) return "";
    if (!previewResult) return "Fill in category data to see calculation";
    const lines: string[] = [];

    if (previewResult.cat10Enabled && previewResult.cat10) {
      const c10 = previewResult.cat10;
      const meta = c10.metadata;
      if (meta.tier === "TIER_1") {
        const ef = (meta.gridFactor / 1000).toFixed(4);
        lines.push(`Cat10 (T1): ${meta.energyConsumed} kWh × ${ef} tCO₂e/kWh × ${meta.allocationPct ?? 100}% = ${c10.scope3CO2e.toFixed(4)} tCO₂e`);
      } else if (meta.tier === "TIER_2") {
        const ef = (meta.industryFactor / 1000).toFixed(4);
        lines.push(`Cat10 (T2): ${meta.massSold} kg × ${ef} tCO₂e/kg = ${c10.scope3CO2e.toFixed(4)} tCO₂e`);
      } else if (meta.tier === "TIER_3") {
        const ef = (meta.eeioFactor / 1000).toFixed(6);
        lines.push(`Cat10 (T3): $${meta.revenue} × ${ef} tCO₂e/$ = ${c10.scope3CO2e.toFixed(4)} tCO₂e`);
      } else {
        lines.push(`Cat10: ${c10.scope3CO2e.toFixed(4)} tCO₂e`);
      }
    }

    if (previewResult.cat11Enabled && previewResult.cat11) {
      const c11 = previewResult.cat11;
      const meta = c11.metadata;
      const efRaw = efOverrides?.["MATERIAL"] ?? cat11?.gridFactor ?? 0;
      const ef = (efRaw / 1000).toFixed(4);
      if (meta.pathway === "A") {
        if (meta.pathwayATier === "TIER_1") {
          lines.push(`Cat11 (A-T1): ${meta.meteredKwh} kWh × ${ef} tCO₂e/kWh = ${c11.scope3CO2e.toFixed(4)} tCO₂e`);
        } else {
          lines.push(`Cat11 (A-T2): ${cat11?.unitsSold ?? "?"} units × ${meta.dailyEnergyKWh} kWh/day × ${meta.operatingDays} days × ${meta.lifespanYears} yrs × ${ef} tCO₂e/kWh = ${c11.scope3CO2e.toFixed(4)} tCO₂e`);
        }
      } else if (meta.pathway === "B") {
        lines.push(`Cat11 (B): ${cat11?.unitsSold ?? "?"} units × ${meta.gasCapacityKg} kg × ${meta.annualLeakRate}/yr × ${meta.lifespanYears} yrs × ${meta.gwpFactor} GWP = ${c11.scope3CO2e.toFixed(4)} tCO₂e`);
      } else if (meta.pathway === "C") {
        const cf = (meta.combustionFactor / 1000).toFixed(4);
        lines.push(`Cat11 (C): ${meta.volumeSold} L × ${cf} tCO₂e/L = ${c11.scope3CO2e.toFixed(4)} tCO₂e`);
      } else if (meta.pathway === "D") {
        lines.push(`Cat11 (D): ${cat11?.unitsSold ?? "?"} units × ${meta.avgEnergyPerAction} kWh/use × ${meta.actionsOverLifespan} uses × ${ef} tCO₂e/kWh = ${c11.scope3CO2e.toFixed(4)} tCO₂e`);
      } else {
        lines.push(`Cat11: ${c11.scope3CO2e.toFixed(4)} tCO₂e`);
      }
    }

    if (previewResult.cat12Enabled && previewResult.cat12) {
      const c12 = previewResult.cat12;
      const pMass = cat12?.productMassKg ?? 0;
      const pkgMass = cat12?.packagingMassKg ?? 0;
      const totalMass = pMass + pkgMass;
      const transFormula = totalMass > 0 ? `(${pMass}+${pkgMass}) kg × ${cat12?.avgTransportKm ?? 0} km × EF` : "";
      lines.push(`Cat12 (${c12.metadata.tier}): ${transFormula ? transFormula + " " : ""}= Transport ${c12.transportEmissions.toFixed(4)} + Disposal ${c12.disposalEmissions.toFixed(4)} = ${c12.scope3CO2e.toFixed(4)} tCO₂e`);
    }

    return lines.length > 0 ? lines.join("  +  ") : "Fill in category data to see calculation";
  }, [classification, previewResult, cat10, cat11, cat12, efOverrides]);

  // ─── Category flags ──────────────────────────────
  const cat10Active = classification?.isIntermediate ?? false;
  const cat11Active = (() => {
    if (!classification) return false;
    return classification.energyType !== "NONE" || classification.indirectEnergy;
  })();
  const cat12Active = classification?.isPhysicalProduct ?? false;
  const cat11EnergyType = classification?.energyType ?? "NONE";
  const cat11IndirectEnergy = classification?.indirectEnergy ?? false;

  // ─── Build body ──────────────────────────────────
  const buildBody = (): Record<string, any> => ({
    company,
    userEmail: "",
    productName,
    productId,
    financialYear,
    classification,
    cat10,
    cat11,
    cat12,
    efOverrides,
    efMetadata,
  });

  const goToWizard = () => { setResumeWizardStep(4); setStep("wizard"); };

  // ─── Wizard ──────────────────────────────────────
  const handleWizardComplete = (data: ClassificationData) => {
    setClassification(data);
    setResumeWizardStep(null);
    setStep("forms");
  };

  // ─── Save ────────────────────────────────────────
  const handleSave = async () => {
    if (!classification) return;
    setSaving(true);
    try {
      const body = buildBody();
      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      let data;

      if (isEditing && editRecord?._id) {
        // Set body.id for ALL editing (draft or final) — POST update block
        // handles the transition: isDraft is undefined → false (promote to main)
        body.id = editRecord._id;
        const res = await fetch(`/api/ghg/sold-products?${params}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      } else {
        const res = await fetch(`/api/ghg/sold-products?${params}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        data = await res.json();
      }

      if (!data.success) {
        alert("Save failed: " + (data.error || data.message || "Unknown error"));
        return;
      }
      if (isEditing) {
        onSaved?.();
        onComplete?.();
        onClose?.();
        return;
      }
      setResult(data.calculation);
      setStep("result");
    } catch (err) {
      alert("Save failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!classification) return;
    setSaving(true);
    try {
      const body = buildBody();
      body.isDraft = true;
      const params = new URLSearchParams({ company: company || "", fy: financialYear });

      // Always set body.id when editing — the update block flips isDraft to true,
      // moving the SAME record to drafts (identity preserved, not copied).
      if (isEditing && editRecord?._id) {
        body.id = editRecord._id;
      }

      const res = await fetch(`/api/ghg/sold-products?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (data.success) {
        onSaved?.();
        onComplete?.();
        onClose?.();
      } else {
        alert("Save draft failed: " + (data.error || data.message || "Unknown error"));
      }
    } catch (err) {
      alert("Save draft failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  // ─── Wizard step ─────────────────────────────────
  if (step === "wizard") {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-[#0f2f4a]">
          Product Classification Gateway
        </h2>
        <ProductClassificationWizard
          onComplete={handleWizardComplete}
          onBack={onCancel}
          initialStep={resumeWizardStep ?? undefined}
          initialData={resumeWizardStep && classification ? classification : undefined}
        />
      </div>
    );
  }

  // ─── Forms step (with pinned preview + footer) ───
  if (step === "forms") {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0">
        <div className="flex-1 overflow-y-auto min-h-0 space-y-5 pb-3">
          <button onClick={goToWizard} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1 mb-2">← Back</button>

          <div className="rounded-xl border border-[#007a5a]/20 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-[#0f2f4a]">
              Product Details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Product Name
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="w-full text-black rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  placeholder="e.g. Industrial Pump"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Product ID
                </label>
                <input
                  type="text"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full text-black rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  placeholder="e.g. SKU-001"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Financial Year
                </label>
                <select
                  value={financialYear}
                  onChange={(e) => setFinancialYear(e.target.value)}
                  className="w-full text-black rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="FY2026">FY2026</option>
                  <option value="FY2025">FY2025</option>
                  <option value="FY2027">FY2027</option>
                </select>
              </div>
            </div>
          </div>

          {cat10Active && (
            <Category10Form
              data={cat10 || undefined}
              onChange={(d) => setCat10(d)}
            />
          )}

          {cat11Active && (
            <Category11Form
              energyType={cat11EnergyType}
              indirectEnergy={cat11IndirectEnergy}
              data={cat11 || undefined}
              onChange={(d) => setCat11(d)}
            />
          )}

          {cat12Active && (
            <Category12Form
              data={cat12 || undefined}
              onChange={(d) => setCat12(d)}
            />
          )}

          <EmissionFactorBlock category="MATERIAL" value={efMetadata} onChange={setEfMetadata} />
        </div>

        {/* Pinned bottom: preview + footer */}
        <div className="flex-shrink-0 border-t border-gray-200 bg-[#f7fafc] pt-3 pb-1">
          <LiveCalcPreview
            compact
            efMetadata={efMetadata}
            resultUnit="tCO₂e"
            inputs={(() => {
              const map: Record<string, { label: string; value: string | number; unit?: string }> = {};
              map.product = { label: "Product", value: productName || "—" };
              map.financialYear = { label: "FY", value: financialYear };
              if (previewResult?.cat10Enabled && previewResult.cat10) {
                map.cat10 = { label: "Cat 10", value: `${previewResult.cat10.scope3CO2e.toFixed(2)} tCO₂e` };
              } else if (cat10Active) {
                map.cat10 = { label: "Cat 10", value: "—" };
              }
              if (previewResult?.cat11Enabled && previewResult.cat11) {
                map.cat11 = { label: "Cat 11", value: `${previewResult.cat11.scope3CO2e.toFixed(2)} tCO₂e` };
              } else if (cat11Active) {
                map.cat11 = { label: "Cat 11", value: "—" };
              }
              if (previewResult?.cat12Enabled && previewResult.cat12) {
                map.cat12 = { label: "Cat 12", value: `${previewResult.cat12.scope3CO2e.toFixed(2)} tCO₂e` };
              } else if (cat12Active) {
                map.cat12 = { label: "Cat 12", value: "—" };
              }
              return map;
            })()}
            formula={previewFormula}
            result={previewResult?.totalScope3CO2e ?? 0}
          />

          <GatewayFooter
            onCancel={goToWizard}
            onSaveDraft={handleSaveDraft}
            onSave={handleSave}
            saving={saving}
            saveLabel="Save Product"
            draftLabel="Save as Draft"
          />
        </div>
      </div>
    );
  }

  // ─── Result step ─────────────────────────────────
  if (step === "result") {
    const r = result;
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <h2 className="mb-4 text-lg font-semibold text-[#0f2f4a]">
            Product Saved — Calculation Results
          </h2>

          <div className="mb-4 rounded-lg bg-[#0f2f4a] p-4 text-white">
            <span className="text-2xl font-bold">
              {r?.totalScope3CO2e.toFixed(2)}
            </span>
            <span className="ml-2 text-sm text-gray-300">
              tCO₂e Total Scope 3
            </span>
          </div>

          <div className="space-y-2">
            {r?.cat10Enabled && (
              <div className="flex justify-between rounded bg-white px-3 py-2 text-sm">
                <span>Category 10 (Processing)</span>
                <span className="font-medium">
                  {r.cat10?.scope3CO2e.toFixed(2)} tCO₂e
                </span>
              </div>
            )}
            {r?.cat11Enabled && (
              <div className="flex justify-between text-black rounded bg-white px-3 py-2 text-sm">
                <span>Category 11 (Use — Path {r.cat11Pathway})</span>
                <span className="font-medium">
                  {r.cat11?.scope3CO2e.toFixed(2)} tCO₂e
                </span>
              </div>
            )}
            {r?.cat12Enabled && (
              <div className="flex justify-between text-black rounded bg-white px-3 py-2 text-sm">
                <span>Category 12 (EoL)</span>
                <span className="font-medium">
                  {r.cat12?.scope3CO2e.toFixed(2)} tCO₂e
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => {
              setStep("wizard");
              setClassification(null);
              setCat10(null);
              setCat11(null);
              setCat12(null);
              setResult(null);
            }}
            className="rounded-lg bg-[#007a5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#00694e]"
          >
            Add Another Product
          </button>
          <button
            onClick={() => { onComplete(); onClose?.(); }}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return null;
}
