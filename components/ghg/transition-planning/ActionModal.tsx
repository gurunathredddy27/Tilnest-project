"use client";

import { useState, useEffect, useMemo } from "react";
import { useCompany } from "@/context/CompanyContext";
import {
  ACTION_TYPE_LABELS, STATUS_LABELS,
} from "@/lib/ghg/transition-planning/constants";
import type { TransitionAction, ActionType, ActionStatus, ProjectionYear } from "@/lib/ghg/transition-planning/types";
import SolutionBrowser, { sectorToActionType } from "./SolutionBrowser";

type Props = {
  action: TransitionAction | null;
  baseline: { scope1: number; scope2: number; scope3: number } | null;
  onClose: () => void;
  onSaved: () => void;
};

export default function ActionModal({ action, baseline, onClose, onSaved }: Props) {
  const { company, financialYear } = useCompany();
  const [saving, setSaving] = useState(false);
  const [showBrowser, setShowBrowser] = useState(false);

  const [name, setName] = useState("");
  const [type, setType] = useState<ActionType>("ENERGY");
  const [status, setStatus] = useState<ActionStatus>("PLANNED");
  const [location, setLocation] = useState("");
  const [assignedOwner, setAssignedOwner] = useState("");
  const [targetYear, setTargetYear] = useState<ProjectionYear>(2030);
  const [description, setDescription] = useState("");
  const [capitalInvestment, setCapitalInvestment] = useState(0);
  const [expectedEnergySavingsKwh, setExpectedEnergySavingsKwh] = useState(0);
  const [currentUtilityRate, setCurrentUtilityRate] = useState(0.25);
  const [expectedEmissionReductionPct, setExpectedEmissionReductionPct] = useState(0);

  const [solutionSource, setSolutionSource] = useState("");
  const [solutionName, setSolutionName] = useState("");
  const [solutionSector, setSolutionSector] = useState("");
  const [solutionCluster, setSolutionCluster] = useState("");
  const [solutionAdoptionUnit, setSolutionAdoptionUnit] = useState("");
  const [solutionEffectiveness, setSolutionEffectiveness] = useState<number | null>(null);
  const [solutionClassification, setSolutionClassification] = useState("");

  const [adoptionUnits, setAdoptionUnits] = useState(0);

  useEffect(() => {
    if (action) {
      setName(action.name);
      setType(action.type);
      setStatus(action.status);
      setLocation(action.location);
      setAssignedOwner(action.assignedOwner);
      setTargetYear(action.targetYear);
      setDescription(action.description);
      setCapitalInvestment(action.capitalInvestment);
      setExpectedEnergySavingsKwh(action.expectedEnergySavingsKwh);
      setCurrentUtilityRate(action.currentUtilityRate);
      setExpectedEmissionReductionPct(action.expectedEmissionReductionPct);
      setSolutionSource(action.solutionSource || "");
      setSolutionName(action.solutionName || "");
      setSolutionSector(action.solutionSector || "");
      setSolutionCluster(action.solutionCluster || "");
      setSolutionAdoptionUnit(action.solutionAdoptionUnit || "");
      setSolutionEffectiveness(action.solutionEffectivenessTCO2ePerUnit ?? null);
      setSolutionClassification(action.solutionClassification || "");
      setAdoptionUnits(action.adoptionUnits || 0);
    }
  }, [action]);

  const annualReduction = solutionEffectiveness != null ? adoptionUnits * solutionEffectiveness : 0;
  const hasSolution = !!solutionName;

  const netSavings = expectedEnergySavingsKwh * currentUtilityRate;
  const paybackPeriod = netSavings > 0 ? capitalInvestment / netSavings : Infinity;

  const SCOPE_MAP: Record<string, string> = {
    ENERGY: "scope2", TRAVEL: "scope3", WASTE: "scope3",
    PROCESS: "scope1", TRANSPORT: "scope3", OTHER: "scope1",
  };
  const scope = SCOPE_MAP[type] || "scope1";
  const baselineVal = scope === "scope1" ? (baseline?.scope1 || 0) : scope === "scope2" ? (baseline?.scope2 || 0) : (baseline?.scope3 || 0);
  const netGhgAbatement = baselineVal * (expectedEmissionReductionPct / 100);
  const fyMatch = financialYear.match(/FY(\d{4})/);
  const baselineYear = fyMatch ? parseInt(fyMatch[1]) : new Date().getFullYear();
  const usefulLife = Math.max(targetYear - baselineYear, 1);
  const annualizedCapEx = capitalInvestment / usefulLife;
  const mac = netGhgAbatement > 0 ? (annualizedCapEx - netSavings) / netGhgAbatement : 0;

  const handleSelectSolution = (sol: any) => {
    setSolutionSource(sol.source || "PROJECT_DRAWDOWN");
    setSolutionName(sol.solutionName);
    setSolutionSector(sol.sector);
    setSolutionCluster(sol.cluster);
    setSolutionAdoptionUnit(sol.adoptionUnit);
    setSolutionEffectiveness(sol.effectivenessTCO2ePerUnit);
    setSolutionClassification(sol.classification);

    setName(sol.solutionName);
    setType(sectorToActionType(sol.sector));
    setDescription(`Sector: ${sol.sector} | Cluster: ${sol.cluster} | Source: ${sol.source}`);
    if (sol.adoptionUnit && sol.adoptionUnit !== "—") {
      setDescription(prev => `${prev} | Unit: ${sol.adoptionUnit}`);
    }

    setAdoptionUnits(0);
    setExpectedEmissionReductionPct(0);

    setShowBrowser(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const body: any = {
        _action: action?._id ? "update" : "create",
        company,
        name, type, status, location, assignedOwner, targetYear, description,
        capitalInvestment, expectedEnergySavingsKwh, currentUtilityRate,
        expectedEmissionReductionPct,
        baselineScope1: baseline?.scope1 || 0,
        baselineScope2: baseline?.scope2 || 0,
        baselineScope3: baseline?.scope3 || 0,
      };
      if (hasSolution) {
        body.solutionSource = solutionSource;
        body.solutionName = solutionName;
        body.solutionSector = solutionSector;
        body.solutionCluster = solutionCluster;
        body.solutionAdoptionUnit = solutionAdoptionUnit;
        body.solutionEffectivenessTCO2ePerUnit = solutionEffectiveness;
        body.solutionClassification = solutionClassification;
        body.adoptionUnits = adoptionUnits;
        body.annualReductionTCO2e = annualReduction;
      }
      if (action?._id) body.id = action._id;

      const params = new URLSearchParams({ company: company || "", fy: financialYear });
      const res = await fetch(`/api/ghg/transition-planning?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) {
        alert("Save failed: " + (data.message || "Unknown error"));
        return;
      }
      onSaved();
    } catch (err) {
      alert("Save failed: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  const clearSolution = () => {
    setSolutionSource("");
    setSolutionName("");
    setSolutionSector("");
    setSolutionCluster("");
    setSolutionAdoptionUnit("");
    setSolutionEffectiveness(null);
    setSolutionClassification("");
    setAdoptionUnits(0);
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl w-[92vw] max-w-4xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center z-10">
          <h2 className="text-lg font-semibold text-[#0F2F4A]">
            {action ? "Edit Action" : "Add Action"}
          </h2>
          <div className="flex items-center gap-2">
            {!showBrowser && !action && (
              <button
                onClick={() => setShowBrowser(true)}
                className="flex items-center gap-1.5 rounded-lg border border-[#007a5a]/30 px-3 py-1.5 text-xs font-medium text-[#007a5a] hover:bg-[#007a5a]/5"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                Browse Solutions
              </button>
            )}
            <button onClick={onClose} className="text-xl text-gray-500 hover:text-black">✕</button>
          </div>
        </div>

        {showBrowser ? (
          <div className="p-6">
            <SolutionBrowser
              onSelect={handleSelectSolution}
              onBack={() => setShowBrowser(false)}
            />
          </div>
        ) : (
          <div className="p-6 space-y-6">
            {hasSolution && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-3 flex items-start justify-between">
                <div>
                  <div className="text-xs font-medium text-green-700">Solution Library Reference</div>
                  <div className="text-sm font-semibold text-black mt-0.5">{solutionName}</div>
                  <div className="text-xs text-green-700 mt-0.5">{solutionSector} — {solutionCluster}</div>
                  {solutionAdoptionUnit && solutionAdoptionUnit !== "—" && (
                    <div className="text-xs text-green-600 mt-0.5">Unit of adoption: {solutionAdoptionUnit}</div>
                  )}
                  {solutionEffectiveness != null ? (
                    <div className="text-xs text-green-600">Impact factor: {solutionEffectiveness.toLocaleString()} tCO₂e/yr per unit</div>
                  ) : (
                    <div className="text-xs text-amber-600 mt-0.5 font-medium">Effectiveness data unavailable — reduction cannot currently be estimated via adoption</div>
                  )}
                </div>
                <button onClick={clearSolution} className="text-xs text-gray-400 hover:text-red-500 underline">Remove</button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Action Name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  placeholder="e.g. LED Lighting Retrofit"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as ActionType)}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                >
                  {Object.entries(ACTION_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ActionStatus)}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                >
                  {Object.entries(STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Target Year</label>
                <select
                  value={targetYear}
                  onChange={(e) => setTargetYear(Number(e.target.value) as ProjectionYear)}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                >
                  <option value={2030}>2030</option>
                  <option value={2040}>2040</option>
                  <option value={2050}>2050</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  placeholder="e.g. Head Office Melbourne"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assigned Owner</label>
                <input
                  value={assignedOwner}
                  onChange={(e) => setAssignedOwner(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  placeholder="e.g. Sarah Taylor"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                placeholder="Brief description of the action..."
              />
            </div>

            {hasSolution && solutionEffectiveness != null ? (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                <h3 className="font-semibold text-[#0F2F4A] mb-3">Adoption-Based Reduction</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Adoption Units {solutionAdoptionUnit && solutionAdoptionUnit !== "—" ? `(${solutionAdoptionUnit})` : ""}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={adoptionUnits || ""}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setAdoptionUnits(val);
                        const annual = solutionEffectiveness * val;
                        if (baselineVal > 0) {
                          setExpectedEmissionReductionPct(Math.min((annual / baselineVal) * 100, 100));
                        }
                      }}
                      placeholder="e.g. 50"
                      className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                    />
                  </div>
                  <div className="flex flex-col justify-center">
                    <div className="text-xs text-gray-500">Annual Reduction Estimate</div>
                    <div className="text-xl font-bold text-[#007a5a]">{annualReduction.toFixed(2)} <span className="text-sm font-normal text-gray-500">tCO₂e/yr</span></div>
                    <div className="text-xs text-gray-400">
                      {adoptionUnits || 0} × {solutionEffectiveness.toLocaleString()} tCO₂e/yr
                    </div>
                  </div>
                </div>
              </div>
            ) : hasSolution ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <h3 className="font-semibold text-[#0F2F4A] mb-1">Adoption-Based Reduction</h3>
                <p className="text-sm text-amber-700 font-medium">Reduction cannot currently be estimated</p>
                <p className="text-xs text-amber-600 mt-1">
                  {solutionName} has no verified per-unit effectiveness in the source dataset.
                  Use the Environmental Inputs section below to estimate reduction as a percentage of baseline instead.
                </p>
              </div>
            ) : null}

            <div className="bg-gray-50 rounded-xl p-4 space-y-4">
              <h3 className="font-semibold text-[#0F2F4A]">Financial Inputs</h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Capital Investment ($)</label>
                  <input
                    type="number"
                    value={capitalInvestment}
                    onChange={(e) => setCapitalInvestment(Number(e.target.value))}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expected Energy Savings (kWh/year)</label>
                  <input
                    type="number"
                    value={expectedEnergySavingsKwh}
                    onChange={(e) => setExpectedEnergySavingsKwh(Number(e.target.value))}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Utility Rate ($/kWh)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={currentUtilityRate}
                    onChange={(e) => setCurrentUtilityRate(Number(e.target.value))}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  />
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 space-y-4">
              <h3 className="font-semibold text-[#0F2F4A]">Environmental Inputs</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expected Emission Reduction (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={expectedEmissionReductionPct}
                    onChange={(e) => setExpectedEmissionReductionPct(Number(e.target.value))}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  />
                </div>
                <div className="text-sm text-gray-500 flex items-end">
                  Applied to: <span className="font-medium text-[#0F2F4A] ml-1">{scope.toUpperCase()}</span>
                  <span className="text-gray-400 ml-1">(baseline: {baselineVal.toFixed(2)} tCO₂e)</span>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 rounded-xl p-4">
              <h3 className="font-semibold text-[#0F2F4A] mb-3">Return on Investment Estimate</h3>
              <div className="grid grid-cols-5 gap-4 text-center">
                <div>
                  <p className="text-xs text-gray-500">Capital Investment</p>
                  <p className="text-lg font-bold text-[#0F2F4A]">${capitalInvestment.toFixed(0)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Net Cost Savings</p>
                  <p className="text-lg font-bold text-green-600">${netSavings.toFixed(2)}<span className="text-xs font-normal">/yr</span></p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Net GHG Abatement</p>
                  <p className="text-lg font-bold text-green-600">{netGhgAbatement.toFixed(2)}<span className="text-xs font-normal"> tCO₂e</span></p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Payback Period</p>
                  <p className="text-lg font-bold text-[#0F2F4A]">{isFinite(paybackPeriod) ? paybackPeriod.toFixed(1) : "∞"}<span className="text-xs font-normal"> yrs</span></p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Marginal Abatement Cost</p>
                  <p className="text-lg font-bold text-[#0F2F4A]">${mac.toFixed(2)}<span className="text-xs font-normal">/tCO₂e</span></p>
                </div>
              </div>
            </div>

            <div className="bg-green-50 rounded-xl p-4">
              <h3 className="font-semibold text-[#0F2F4A] mb-2">Expected Impacts</h3>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>↓ {expectedEmissionReductionPct}% {scope === "scope2" ? "Purchased electricity" : scope === "scope3" ? "Scope 3 emissions" : "Direct emissions"}</li>
                {expectedEnergySavingsKwh > 0 && (
                  <li>↓ {expectedEnergySavingsKwh.toLocaleString()} kWh/year energy savings</li>
                )}
                {netSavings > 0 && (
                  <li>↑ ${netSavings.toFixed(2)}/year cost savings</li>
                )}
                {hasSolution && annualReduction > 0 && (
                  <li>↓ {annualReduction.toFixed(2)} tCO₂e/yr from {solutionName} adoption ({adoptionUnits} {solutionAdoptionUnit})</li>
                )}
              </ul>
            </div>
          </div>
        )}

        {!showBrowser && (
          <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex justify-end gap-3">
            {hasSolution && (
              <button
                onClick={() => setShowBrowser(true)}
                className="px-4 py-2 text-sm text-[#007a5a] border border-[#007a5a]/30 rounded-lg hover:bg-[#007a5a]/5"
              >
                Change Solution
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !name.trim()}
              className="px-6 py-2 text-sm font-medium text-white bg-[#0B8F72] rounded-lg hover:bg-[#0B8F72]/90 disabled:opacity-50"
            >
              {saving ? "Saving..." : action ? "Update Action" : "Create Action"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
