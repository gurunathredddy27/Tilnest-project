"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type {
  ScenarioConfig,
  ScenarioAsset,
  TransitionRisk,
  RiskQuantification,
  HazardType,
  ExposureLevel,
  PerilImpact,
  MappedOpportunity,
  KPIAlignment,
  FinancialModelerRow,
  ERMRiskEntry,
  ScenarioAssumption,
  ReadinessStatus,
  NGFSScenarioId,
} from "@/lib/ghg/scenario-analysis/types";
import {
  ASSET_CATEGORY_LABELS,
  ASSET_CATEGORY_COLORS,
  RESILIENCE_LABELS,
  EMPTY_RESILIENCE_EVALUATION,
  HAZARD_TYPES,
  buildDefaultFinancialModelerRows,
  computeVulnerabilityModifier,
  DEFAULT_PROJECTION_START_YEAR,
  DEFAULT_PROJECTION_YEARS,
  DEFAULT_BASE_HAZARD_IMPACT,
  DEFAULT_ASSET_VALUE,
} from "@/lib/ghg/scenario-analysis/constants";
import { useHazardTypes, useDefaultAssumptions } from "@/lib/ghg/scenario-analysis/useLciData";
import HazardMap from "./HazardMap";
import ConfigSummary from "./ConfigSummary";
import PerAssetHazardExposure from "./PerAssetHazardExposure";
import TransitionRiskLibrary from "./TransitionRiskLibrary";
import RiskQuantificationTable from "./RiskQuantificationTable";
import HazardBreakdownCharts from "./HazardBreakdownCharts";
import FinancialFlowWidget from "./FinancialFlowWidget";
import VulnerabilityMatrix from "./VulnerabilityMatrix";
import ResilienceEvaluation from "./ResilienceEvaluation";
import OpportunityMappingCanvas from "./OpportunityMappingCanvas";
import FinancialModeler from "./FinancialModeler";
import ERMIntegration from "./ERMIntegration";
import ExecutiveSummary from "./ExecutiveSummary";
import RisksOpportunitiesSummary from "./RisksOpportunitiesSummary";
import ExecutiveKPIRibbon from "./ExecutiveKPIRibbon";
import CumulativeValueChart from "./CumulativeValueChart";
import TransitionPlanLinker from "./TransitionPlanLinker";
import NGFSDataPanel from "./NGFSDataPanel";
import EnhancedAssetForm from "./EnhancedAssetForm";
import TransitionRiskAutoCalc from "./TransitionRiskAutoCalc";
import PhysicalRiskHEVPanel from "./PhysicalRiskHEVPanel";
import CreditMetricsPanel from "./CreditMetricsPanel";
import ClimateVaRDashboard from "./ClimateVaRDashboard";
import MonteCarloPanel from "./MonteCarloPanel";
import CopulaCorrelationPanel from "./CopulaCorrelationPanel";
import ICAAPCapitalPanel from "./ICAAPCapitalPanel";
import { MapPin, Shield, AlertTriangle, ArrowLeftRight, DollarSign, BarChart3, Lightbulb, Grid3x3, FileText, List, Pencil, Trash2, X, Database, Activity, Layers, CreditCard, TrendingUp, Zap, Network, AlertCircle } from "lucide-react";

type Props = {
  config: ScenarioConfig;
  assets: ScenarioAsset[];
  company: string;
  financialYear: string;
  onReconfigure: () => void;
  onAssetsChange?: (assets: ScenarioAsset[]) => void;
};

type ResilienceFormData = {
  resourceFlexibility: string;
  diversificationOptions: string;
  capitalReallocation: string;
  overallReadiness: string;
};

const VULN_COLORS: Record<string, { bg: string; text: string }> = {
  LOW: { bg: "bg-green-100", text: "text-green-700" },
  MEDIUM: { bg: "bg-amber-100", text: "text-amber-700" },
  HIGH: { bg: "bg-red-100", text: "text-red-700" },
};

const TABS = [
  { key: "hazard", label: "Hazard Map", icon: MapPin },
  { key: "risk", label: "Risk Library", icon: ArrowLeftRight },
  { key: "quant", label: "Financial Quantification", icon: DollarSign },
  { key: "auto-tr", label: "Auto TR", icon: Activity },
  { key: "physical", label: "Physical Risk Outputs", icon: BarChart3 },
  { key: "credit", label: "Credit Metrics", icon: CreditCard },
  { key: "cvar", label: "Climate VaR", icon: TrendingUp },
  { key: "mc", label: "Monte Carlo", icon: Zap },
  { key: "copula", label: "Copula Correlation", icon: Network },
  { key: "icaap", label: "ICAAP Capital", icon: Shield },
  { key: "opportunity", label: "Opportunity", icon: Lightbulb },
  { key: "ngfs", label: "Scenario Data", icon: Database },
  { key: "erm", label: "ERM Integration", icon: Grid3x3 },
  { key: "summary", label: "Executive Summary", icon: FileText },
  { key: "registers", label: "Risk & Opp. Registers", icon: List },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const OPPORTUNITY_SUB_TABS = [
  { key: "sandbox", label: "Opportunity Sandbox" },
  { key: "financial", label: "Financial Modeler" },
  { key: "roadmap", label: "Value Roadmap" },
] as const;

type OpportunitySubTab = (typeof OPPORTUNITY_SUB_TABS)[number]["key"];

type VulnLevel = "LOW" | "MEDIUM" | "HIGH";

function computePerilImpacts(assets: ScenarioAsset[]): PerilImpact[] {
  const counts: Record<HazardType, { impact: number; count: number }> = {} as any;
  HAZARD_TYPES.forEach((h) => {
    counts[h.id] = { impact: 0, count: 0 };
  });

  assets.forEach((asset) => {
    const vulnMultiplier =
      asset.vulnerabilityModifier === "HIGH" ? 1.0 :
      asset.vulnerabilityModifier === "MEDIUM" ? 0.5 : 0.2;

    const baseImpactPerHazard = DEFAULT_BASE_HAZARD_IMPACT * vulnMultiplier;

    const res = asset.resilience;
    const floodDampening = res.floodDefenses === "HIGH" ? 0.3 : res.floodDefenses === "MEDIUM" ? 0.6 : 1.0;
    const heatDampening = res.coolingCapacity === "HIGH" ? 0.3 : res.coolingCapacity === "MEDIUM" ? 0.6 : 1.0;
    const structDampening = res.structuralRating === "HIGH" ? 0.4 : res.structuralRating === "MEDIUM" ? 0.7 : 1.0;

    const hazardDampening: Record<HazardType, number> = {
      COASTAL_FLOODING: floodDampening,
      RIVERINE_FLOODING: floodDampening,
      URBAN_FLOOD: floodDampening,
      BUSHFIRE: structDampening,
      EXTREME_HEAT: heatDampening,
      SEA_LEVEL_RISE: floodDampening * 1.2,
      DROUGHT: heatDampening * 1.1,
    };

    HAZARD_TYPES.forEach((h) => {
      const dampening = Math.min(hazardDampening[h.id], 1.0);
      counts[h.id].impact += baseImpactPerHazard * dampening;
      counts[h.id].count += 1;
    });
  });

  return HAZARD_TYPES.map((h) => ({
    hazardType: h.id,
    financialImpact: Math.round(counts[h.id].impact),
    assetCount: counts[h.id].count,
  })).filter((p) => p.financialImpact > 0);
}

function computeVulnMatrix(assets: ScenarioAsset[]): Record<ExposureLevel, Record<VulnLevel, number>> {
  const matrix: Record<ExposureLevel, Record<VulnLevel, number>> = {
    LOW: { LOW: 0, MEDIUM: 0, HIGH: 0 },
    MEDIUM: { LOW: 0, MEDIUM: 0, HIGH: 0 },
    HIGH: { LOW: 0, MEDIUM: 0, HIGH: 0 },
  };

  assets.forEach((asset) => {
    const exposure: ExposureLevel =
      asset.category === "DIRECT_OPERATIONS" ? "HIGH" :
      asset.category === "UPSTREAM" ? "MEDIUM" : "LOW";
    const vuln = asset.vulnerabilityModifier as VulnLevel;
    matrix[exposure][vuln] += DEFAULT_ASSET_VALUE;
  });

  return matrix;
}

export default function ScenarioDashboard({ config, assets, company, financialYear, onReconfigure, onAssetsChange }: Props) {
  const { data: HAZARD_TYPES } = useHazardTypes();
  const { data: EXEC_SUMMARY_DEFAULT_ASSUMPTIONS } = useDefaultAssumptions();
  const [activeTab, setActiveTab] = useState<TabKey>("hazard");
  const [opportunitySubTab, setOpportunitySubTab] = useState<OpportunitySubTab>("sandbox");
  const [risks, setRisks] = useState<TransitionRisk[]>([]);
  const [risksLoading, setRisksLoading] = useState(false);
  const [risksError, setRisksError] = useState<string | null>(null);
  const [quantsError, setQuantsError] = useState<string | null>(null);
  const [physicalError, setPhysicalError] = useState<string | null>(null);
  const [opportunityError, setOpportunityError] = useState<string | null>(null);
  const [financialError, setFinancialError] = useState<string | null>(null);

  const handleRisksChange = useCallback(
    (nextRisks: TransitionRisk[]) => {
      setRisks(nextRisks);
      fetch("/api/scenario-analysis/transition-risks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, financialYear, risks: nextRisks }),
      }).catch((err) => console.error("Failed to persist transition risks", err));
    },
    [company, financialYear]
  );
  const [quantifications, setQuantifications] = useState<RiskQuantification[]>([]);
  const [quantsLoading, setQuantsLoading] = useState(false);

  // Physical risk state
  const [totalAssetValue, setTotalAssetValue] = useState(0);
  const [capexGap, setCapexGap] = useState(0);
  const [vulnMatrix, setVulnMatrix] = useState<Record<ExposureLevel, Record<VulnLevel, number>>>({
    LOW: { LOW: 0, MEDIUM: 0, HIGH: 0 },
    MEDIUM: { LOW: 0, MEDIUM: 0, HIGH: 0 },
    HIGH: { LOW: 0, MEDIUM: 0, HIGH: 0 },
  });
  const [resilienceEval, setResilienceEval] = useState<ResilienceFormData>({ ...EMPTY_RESILIENCE_EVALUATION });
  const [resilienceSaving, setResilienceSaving] = useState(false);
  const [physicalLoading, setPhysicalLoading] = useState(false);
  const [physicalSubTab, setPhysicalSubTab] = useState<"hazard" | "vulnerability" | "hev">("hazard");

  // Opportunity state
  const [opportunityMappings, setOpportunityMappings] = useState<MappedOpportunity[]>([]);
  const [opportunityLoading, setOpportunityLoading] = useState(false);
  const opportunityMappingsRef = useRef<MappedOpportunity[]>([]);
  opportunityMappingsRef.current = opportunityMappings;

  // Financial modeler state
  const [financialRows, setFinancialRows] = useState<FinancialModelerRow[]>([]);
  const [financialLoading, setFinancialLoading] = useState(false);
  const [financialScenario, setFinancialScenario] = useState<NGFSScenarioId | "">("");
  const financialScenarioRef = useRef<NGFSScenarioId | "">("");
  financialScenarioRef.current = financialScenario;

  // ERM integration state
  const [ermEntries, setErmEntries] = useState<ERMRiskEntry[]>([]);
  const [ermLoading, setErmLoading] = useState(false);

  // Executive summary state
  const [execAssumptions, setExecAssumptions] = useState<ScenarioAssumption[]>([]);
  const [execLoading, setExecLoading] = useState(false);

  // RO Summary state
  const [readinessMap, setReadinessMap] = useState<Record<string, ReadinessStatus>>({});
  const [roLoading, setRoLoading] = useState(false);

  // Value roadmap state
  const [kpiAlignments, setKpiAlignments] = useState<KPIAlignment[]>([]);
  const [roadmapLoading, setRoadmapLoading] = useState(false);

  // Asset inventory edit modal
  const [editingAsset, setEditingAsset] = useState<ScenarioAsset | null>(null);
  const [editForm, setEditForm] = useState({
    name: "", latitude: "", longitude: "", category: "DIRECT_OPERATIONS" as string,
    description: "",
    floodDefenses: "NONE" as string, coolingCapacity: "NONE" as string,
    structuralRating: "NONE" as string, emergencyProtocol: "NONE" as string,
    replacementValue: "", dailyRevenueAtRisk: "", businessInterruptionValue: "",
    constructionYear: "", buildingStandard: "", equipmentElevation: "",
    existingMitigations: [] as string[], energySourceDependency: "",
  });
  const [editSaving, setEditSaving] = useState(false);
  const [deleteConfirmIdx, setDeleteConfirmIdx] = useState<number | null>(null);

  const openEdit = (asset: ScenarioAsset) => {
    setEditingAsset(asset);
    setEditForm({
      name: asset.name,
      latitude: String(asset.latitude),
      longitude: String(asset.longitude),
      category: asset.category,
      description: asset.description || "",
      floodDefenses: asset.resilience.floodDefenses,
      coolingCapacity: asset.resilience.coolingCapacity,
      structuralRating: asset.resilience.structuralRating,
      emergencyProtocol: asset.resilience.emergencyProtocol,
      replacementValue: asset.replacementValue ? String(asset.replacementValue) : "",
      dailyRevenueAtRisk: asset.dailyRevenueAtRisk ? String(asset.dailyRevenueAtRisk) : "",
      businessInterruptionValue: asset.businessInterruptionValue ? String(asset.businessInterruptionValue) : "",
      constructionYear: asset.constructionYear ? String(asset.constructionYear) : "",
      buildingStandard: asset.buildingStandard || "",
      equipmentElevation: asset.equipmentElevation || "",
      existingMitigations: asset.existingMitigations || [],
      energySourceDependency: asset.energySourceDependency || "",
    });
  };

  const saveAssetEdit = async () => {
    if (!editingAsset || !editForm.name || !editForm.latitude || !editForm.longitude) return;
    setEditSaving(true);
    try {
      const assetId = (editingAsset as any)._id;
      if (assetId) {
        await fetch("/api/scenario-analysis/assets", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: assetId,
            updates: {
              name: editForm.name,
              latitude: Number(editForm.latitude),
              longitude: Number(editForm.longitude),
              category: editForm.category,
              description: editForm.description,
              resilience: {
                floodDefenses: editForm.floodDefenses,
                coolingCapacity: editForm.coolingCapacity,
                structuralRating: editForm.structuralRating,
                emergencyProtocol: editForm.emergencyProtocol,
              },
              replacementValue: editForm.replacementValue ? Number(editForm.replacementValue) : undefined,
              dailyRevenueAtRisk: editForm.dailyRevenueAtRisk ? Number(editForm.dailyRevenueAtRisk) : undefined,
              businessInterruptionValue: editForm.businessInterruptionValue ? Number(editForm.businessInterruptionValue) : undefined,
              constructionYear: editForm.constructionYear ? Number(editForm.constructionYear) : undefined,
              buildingStandard: editForm.buildingStandard || undefined,
              equipmentElevation: editForm.equipmentElevation || undefined,
              existingMitigations: editForm.existingMitigations.length > 0 ? editForm.existingMitigations : undefined,
              energySourceDependency: editForm.energySourceDependency || undefined,
            },
          }),
        });
      }

      const updated: ScenarioAsset = {
        ...editingAsset,
        name: editForm.name,
        latitude: Number(editForm.latitude),
        longitude: Number(editForm.longitude),
        category: editForm.category as any,
        description: editForm.description,
        resilience: {
          floodDefenses: editForm.floodDefenses as any,
          coolingCapacity: editForm.coolingCapacity as any,
          structuralRating: editForm.structuralRating as any,
          emergencyProtocol: editForm.emergencyProtocol as any,
        },
        vulnerabilityModifier: computeVulnerabilityModifier({
          floodDefenses: editForm.floodDefenses as any,
          coolingCapacity: editForm.coolingCapacity as any,
          structuralRating: editForm.structuralRating as any,
          emergencyProtocol: editForm.emergencyProtocol as any,
        }) as any,
        replacementValue: editForm.replacementValue ? Number(editForm.replacementValue) : undefined,
        dailyRevenueAtRisk: editForm.dailyRevenueAtRisk ? Number(editForm.dailyRevenueAtRisk) : undefined,
        businessInterruptionValue: editForm.businessInterruptionValue ? Number(editForm.businessInterruptionValue) : undefined,
        constructionYear: editForm.constructionYear ? Number(editForm.constructionYear) : undefined,
        buildingStandard: editForm.buildingStandard || undefined,
        equipmentElevation: editForm.equipmentElevation as any || undefined,
        existingMitigations: editForm.existingMitigations.length > 0 ? editForm.existingMitigations as any : undefined,
        energySourceDependency: editForm.energySourceDependency as any || undefined,
        updatedAt: new Date(),
      };

      onAssetsChange?.(assets.map((a) => (a === editingAsset ? updated : a)));
      setEditingAsset(null);
    } catch (err) {
      console.error("Failed to update asset", err);
    } finally {
      setEditSaving(false);
    }
  };

  const confirmDelete = async (idx: number) => {
    const asset = assets[idx];
    const assetId = (asset as any)._id;
    if (assetId) {
      try {
        await fetch(`/api/scenario-analysis/assets?id=${assetId}`, { method: "DELETE" });
      } catch (err) {
        console.error("Failed to delete asset from DB", err);
      }
    }
    onAssetsChange?.(assets.filter((_, i) => i !== idx));
    setDeleteConfirmIdx(null);
  };

  const fetchRisks = useCallback(async () => {
    if (!company) return;
    setRisksLoading(true);
    try {
      const res = await fetch(
        `/api/scenario-analysis/transition-risks?company=${encodeURIComponent(company)}&financialYear=${financialYear}`
      );
      const data = await res.json();
      setRisks(data.risks || []);
    } catch {
      setRisksError("Failed to load transition risks. Please try again.");
    } finally {
      setRisksLoading(false);
    }
  }, [company, financialYear]);

  const fetchQuants = useCallback(async () => {
    if (!company) return;
    setQuantsLoading(true);
    try {
      const res = await fetch(
        `/api/scenario-analysis/quantifications?company=${encodeURIComponent(company)}&financialYear=${financialYear}`
      );
      const data = await res.json();
      setQuantifications(data.quantifications || []);
    } catch {
      setQuantsError("Failed to load risk quantifications. Please try again.");
    } finally {
      setQuantsLoading(false);
    }
  }, [company, financialYear]);

  const fetchPhysical = useCallback(async () => {
    if (!company) return;
    setPhysicalLoading(true);
    try {
      const [resilRes, outputsRes] = await Promise.all([
        fetch(`/api/scenario-analysis/resilience?company=${encodeURIComponent(company)}&financialYear=${financialYear}`),
        fetch(`/api/scenario-analysis/physical-risk-outputs?company=${encodeURIComponent(company)}&financialYear=${financialYear}`),
      ]);
      const resilData = await resilRes.json();
      if (resilData.evaluation) {
        const e = resilData.evaluation;
        setResilienceEval({
          resourceFlexibility: e.resourceFlexibility || "",
          diversificationOptions: e.diversificationOptions || "",
          capitalReallocation: e.capitalReallocation || "",
          overallReadiness: e.overallReadiness || "",
        });
      }
      const outputsData = await outputsRes.json();
      if (outputsData.data) {
        const d = outputsData.data;
        if (d.totalAssetValue != null) setTotalAssetValue(d.totalAssetValue);
        if (d.capexAdaptationGap != null) setCapexGap(d.capexAdaptationGap);
        if (d.vulnerabilityMatrix) setVulnMatrix(d.vulnerabilityMatrix);
      }
    } catch {
      setPhysicalError("Failed to load physical risk data. Please try again.");
    } finally {
      setPhysicalLoading(false);
    }
  }, [company, financialYear]);

  const fetchOpportunityMappings = useCallback(async () => {
    if (!company) return;
    setOpportunityLoading(true);
    try {
      const res = await fetch(
        `/api/scenario-analysis/opportunity-mappings?company=${encodeURIComponent(company)}&financialYear=${financialYear}`
      );
      const data = await res.json();
      setOpportunityMappings(data.mappings || []);
    } catch {
      setOpportunityError("Failed to load opportunity mappings. Please try again.");
    } finally {
      setOpportunityLoading(false);
    }
  }, [company, financialYear]);

  const fetchFinancialModeler = useCallback(async () => {
    if (!company) return;
    setFinancialLoading(true);
    try {
      const scenarioParam = financialScenarioRef.current ? `&scenarioId=${encodeURIComponent(financialScenarioRef.current)}` : "";
      const res = await fetch(
        `/api/scenario-analysis/financial-modeler?company=${encodeURIComponent(company)}&financialYear=${financialYear}${scenarioParam}`
      );
      const data = await res.json();
      if (data.data && data.data.rows && data.data.rows.length > 0) {
        setFinancialRows(data.data.rows);
      } else {
        const mappedOpps = opportunityMappingsRef.current
          .filter((m) => m.mappedRiskId && m.opportunityId)
          .map((m) => ({ opportunityId: m.opportunityId, opportunityName: m.opportunityName, category: m.category }));
        setFinancialRows(buildDefaultFinancialModelerRows(mappedOpps));
      }
    } catch {
      setFinancialError("Failed to load financial modeler data. Please try again.");
    } finally {
      setFinancialLoading(false);
    }
  }, [company, financialYear]);

  const fetchERM = useCallback(async () => {
    if (!company) return;
    setErmLoading(true);
    try {
      const res = await fetch(
        `/api/scenario-analysis/erm-integration?company=${encodeURIComponent(company)}&financialYear=${financialYear}`
      );
      const data = await res.json();
      setErmEntries(data.data?.entries || []);
    } catch (err) {
      console.error("Failed to load ERM integration data", err);
    } finally {
      setErmLoading(false);
    }
  }, [company, financialYear]);

  const fetchExecSummary = useCallback(async () => {
    if (!company) return;
    setExecLoading(true);
    try {
      const res = await fetch(
        `/api/scenario-analysis/executive-summary?company=${encodeURIComponent(company)}&financialYear=${financialYear}`
      );
      const data = await res.json();
      if (data.data && data.data.assumptions && data.data.assumptions.length > 0) {
        setExecAssumptions(data.data.assumptions);
      } else {
        setExecAssumptions([...EXEC_SUMMARY_DEFAULT_ASSUMPTIONS]);
      }
    } catch (err) {
      console.error("Failed to load executive summary", err);
      setExecAssumptions([...EXEC_SUMMARY_DEFAULT_ASSUMPTIONS]);
    } finally {
      setExecLoading(false);
    }
  }, [company, financialYear]);

  const fetchROSummary = useCallback(async () => {
    if (!company) return;
    setRoLoading(true);
    try {
      const res = await fetch(
        `/api/scenario-analysis/ro-summary?company=${encodeURIComponent(company)}&financialYear=${financialYear}`
      );
      const data = await res.json();
      setReadinessMap(data.data?.opportunityReadiness || {});
    } catch (err) {
      console.error("Failed to load RO summary", err);
    } finally {
      setRoLoading(false);
    }
  }, [company, financialYear]);

  const fetchKpiAlignments = useCallback(async () => {
    if (!company) return;
    setRoadmapLoading(true);
    try {
      const res = await fetch(`/api/scenario-analysis/kpi-alignments?company=${encodeURIComponent(company)}&financialYear=${financialYear}`);
      const data = await res.json();
      setKpiAlignments(data.alignments || []);
    } catch (err) {
      console.error("Failed to load KPI alignments", err);
    } finally {
      setRoadmapLoading(false);
    }
  }, [company, financialYear]);

  useEffect(() => {
    if (activeTab === "risk") fetchRisks();
    if (activeTab === "quant") {
      fetchRisks();
      fetchQuants();
    }
    if (activeTab === "physical") fetchPhysical();
    if (activeTab === "opportunity") {
      fetchRisks();
      fetchOpportunityMappings();
      fetchFinancialModeler();
      fetchKpiAlignments();
    }
    if (activeTab === "erm") {
      fetchRisks();
      fetchQuants();
      fetchERM();
    }
    if (activeTab === "summary") {
      fetchRisks();
      fetchQuants();
      fetchOpportunityMappings();
      fetchExecSummary();
    }
    if (activeTab === "registers") {
      fetchRisks();
      fetchQuants();
      fetchPhysical();
      fetchOpportunityMappings();
      fetchROSummary();
    }
  }, [activeTab, fetchRisks, fetchQuants, fetchPhysical, fetchOpportunityMappings, fetchFinancialModeler, fetchERM, fetchExecSummary, fetchROSummary, fetchKpiAlignments]);

  // Hazard overlay state (editable from dashboard)
  const [overlayMode, setOverlayMode] = useState<"auto" | "manual">(config.hazardOverlayMode || "auto");
  const [hazards, setHazards] = useState<HazardType[]>(config.selectedHazards || []);
  const [overlaySaving, setOverlaySaving] = useState(false);

  const saveOverlayConfig = useCallback(async (mode: "auto" | "manual", selectedHazards: HazardType[]) => {
    setOverlaySaving(true);
    try {
      await fetch("/api/scenario-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          financialYear,
          timeHorizons: config.timeHorizons,
          justification: config.justification,
          selectedScenarios: config.selectedScenarios,
          hazardOverlayMode: mode,
          selectedHazards: selectedHazards,
        }),
      });
    } catch (err) {
      console.error("Failed to save overlay config", err);
    } finally {
      setOverlaySaving(false);
    }
  }, [company, financialYear, config]);

  // Compute peril impacts from assets
  // Auto-detect hazards when in auto mode and assets change
  useEffect(() => {
    if (overlayMode !== "auto" || assets.length === 0) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/scenario-analysis/auto-detect-hazards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assets: assets.map((a) => ({ latitude: a.latitude, longitude: a.longitude })),
          }),
        });
        const data = await res.json();
        if (!cancelled) {
          const detected: HazardType[] = data.hazards || [];
          setHazards(detected);
          saveOverlayConfig("auto", detected);
        }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [overlayMode, assets]);

  const perilImpacts = useMemo(() => computePerilImpacts(assets), [assets]);
  const totalClimateImpact = useMemo(
    () => perilImpacts.reduce((sum, p) => sum + p.financialImpact, 0),
    [perilImpacts]
  );
  const adjustedValue = totalAssetValue - totalClimateImpact - capexGap;

  // Initialize asset value from assets if empty
  useEffect(() => {
    if (totalAssetValue === 0 && assets.length > 0) {
      setTotalAssetValue(assets.length * DEFAULT_ASSET_VALUE);
      setVulnMatrix(computeVulnMatrix(assets));
    }
  }, [assets, totalAssetValue]);

  // Sync opportunity mappings → financial rows
  useEffect(() => {
    const mappedOpps = opportunityMappings
      .filter((m) => m.mappedRiskId && m.opportunityId)
      .map((m) => ({ opportunityId: m.opportunityId, opportunityName: m.opportunityName, category: m.category }));
    const mappedIds = new Set(mappedOpps.map((o) => o.opportunityId));

    setFinancialRows((prev) => {
      const existingMap = new Map(prev.map((r) => [r.opportunityId, r]));

      const rows = mappedOpps
        .filter((o) => !existingMap.has(o.opportunityId))
        .map((o) => ({ opportunityId: o.opportunityId, opportunityName: o.opportunityName, category: o.category, implementationCapex: 0, short: { opexSavings: 0, newRevenue: 0 }, medium: { opexSavings: 0, newRevenue: 0 }, long: { opexSavings: 0, newRevenue: 0 } }));

      const kept = prev.filter((r) => mappedIds.has(r.opportunityId));

      return [...kept, ...rows];
    });
  }, [opportunityMappings]);

  const materialRisks = risks.filter((r) => r.zone === "MATERIAL");

  const handleQuantChange = useCallback(
    async (q: RiskQuantification) => {
      setQuantifications((prev) => {
        const idx = prev.findIndex((p) => p.riskId === q.riskId);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = q;
          return next;
        }
        return [...prev, q];
      });

      try {
        await fetch("/api/scenario-analysis/quantifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company,
            financialYear,
            quantifications: [q],
          }),
        });
      } catch (err) {
        console.error("Failed to save quantification", err);
      }
    },
    [company, financialYear]
  );

  const saveResilience = useCallback(async () => {
    setResilienceSaving(true);
    try {
      await fetch("/api/scenario-analysis/resilience", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, financialYear, evaluation: resilienceEval }),
      });
    } catch (err) {
      console.error("Failed to save resilience evaluation", err);
    } finally {
      setResilienceSaving(false);
    }
  }, [company, financialYear, resilienceEval]);

  const savePhysicalOutputs = useCallback(
    async (overrides?: { totalAssetValue?: number; capexAdaptationGap?: number; vulnerabilityMatrix?: Record<ExposureLevel, Record<VulnLevel, number>> }) => {
      const payload = {
        totalAssetValue: overrides?.totalAssetValue ?? totalAssetValue,
        capexAdaptationGap: overrides?.capexAdaptationGap ?? capexGap,
        vulnerabilityMatrix: overrides?.vulnerabilityMatrix ?? vulnMatrix,
      };
      try {
        await fetch("/api/scenario-analysis/physical-risk-outputs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ company, financialYear, ...payload }),
        });
      } catch (err) {
        console.error("Failed to save physical risk outputs", err);
      }
    },
    [company, financialYear, totalAssetValue, capexGap, vulnMatrix]
  );

  const handleAssetValueChange = useCallback(
    (v: number) => {
      setTotalAssetValue(v);
      savePhysicalOutputs({ totalAssetValue: v });
    },
    [savePhysicalOutputs]
  );

  const handleCapexGapChange = useCallback(
    (v: number) => {
      setCapexGap(v);
      savePhysicalOutputs({ capexAdaptationGap: v });
    },
    [savePhysicalOutputs]
  );

  const handleVulnCellChange = useCallback(
    (exposure: ExposureLevel, vuln: VulnLevel, value: number) => {
      const next = {
        ...vulnMatrix,
        [exposure]: { ...vulnMatrix[exposure], [vuln]: value },
      };
      setVulnMatrix(next);
      savePhysicalOutputs({ vulnerabilityMatrix: next });
    },
    [vulnMatrix, savePhysicalOutputs]
  );

  const handleOpportunityMappingsChange = useCallback(
    async (newMappings: MappedOpportunity[]) => {
      setOpportunityMappings(newMappings);
      try {
        await fetch("/api/scenario-analysis/opportunity-mappings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company,
            financialYear,
            mappings: newMappings.filter((m) => m.opportunityId),
          }),
        });
      } catch (err) {
        console.error("Failed to save opportunity mappings", err);
      }
    },
    [company, financialYear]
  );

  const handleFinancialRowsChange = useCallback(
    async (newRows: FinancialModelerRow[]) => {
      setFinancialRows(newRows);
      try {
        await fetch("/api/scenario-analysis/financial-modeler", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company,
            financialYear,
            scenarioId: financialScenarioRef.current,
            rows: newRows,
          }),
        });
      } catch (err) {
        console.error("Failed to save financial modeler data", err);
      }
    },
    [company, financialYear]
  );

  const handleERMEntriesChange = useCallback(
    async (newEntries: ERMRiskEntry[]) => {
      setErmEntries(newEntries);
      try {
        await fetch("/api/scenario-analysis/erm-integration", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company,
            financialYear,
            entries: newEntries,
          }),
        });
      } catch (err) {
        console.error("Failed to save ERM integration data", err);
      }
    },
    [company, financialYear]
  );

  const handleExecAssumptionsChange = useCallback(
    async (newAssumptions: ScenarioAssumption[]) => {
      setExecAssumptions(newAssumptions);
      try {
        await fetch("/api/scenario-analysis/executive-summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company,
            financialYear,
            assumptions: newAssumptions,
          }),
        });
      } catch (err) {
        console.error("Failed to save executive summary", err);
      }
    },
    [company, financialYear]
  );

  const handleReadinessChange = useCallback(
    async (opportunityId: string, status: ReadinessStatus) => {
      const next = { ...readinessMap, [opportunityId]: status };
      setReadinessMap(next);
      try {
        await fetch("/api/scenario-analysis/ro-summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company,
            financialYear,
            opportunityReadiness: next,
          }),
        });
      } catch (err) {
        console.error("Failed to save readiness status", err);
      }
    },
    [company, financialYear, readinessMap]
  );

  // Value roadmap — derived from Financial Modeler data
  const PHASE_RANGES: Record<string, [number, number]> = { short: [0, 2], medium: [3, 6], long: [7, 9] };
  const PHASE_KEYS = ["short", "medium", "long"] as const;

  const totalCapex = useMemo(
    () => financialRows.reduce((sum, r) => sum + r.implementationCapex, 0),
    [financialRows]
  );

  const totalValueCreated = useMemo(() => {
    return financialRows.reduce((sum, r) => {
      return sum + PHASE_KEYS.reduce((s, p) => s + r[p].opexSavings + r[p].newRevenue, 0);
    }, 0);
  }, [financialRows]);

  const avgPaybackYears = useMemo(() => {
    if (financialRows.length === 0 || totalCapex === 0) return 0;
    const avgAnnualReturn = totalValueCreated / 10;
    return avgAnnualReturn > 0 ? totalCapex / avgAnnualReturn : 0;
  }, [totalCapex, totalValueCreated, financialRows]);

  const projections = useMemo(() => {
    const years = Array.from({ length: DEFAULT_PROJECTION_YEARS }, (_, i) => {
      const year = DEFAULT_PROJECTION_START_YEAR + i;
      const valueByCategory: Record<string, number> = {
        PRODUCTS_SERVICES: 0, ENERGY_SOURCE: 0, RESOURCE_EFFICIENCY: 0, MARKETS: 0,
      };
      let capex = 0;

      financialRows.forEach((r) => {
        capex += r.implementationCapex / DEFAULT_PROJECTION_YEARS;
        PHASE_KEYS.forEach((phase) => {
          const [start, end] = PHASE_RANGES[phase];
          if (i >= start && i <= end) {
            const phaseYears = end - start + 1;
            const annualValue = (r[phase].opexSavings + r[phase].newRevenue) / phaseYears;
            valueByCategory[r.category] = (valueByCategory[r.category] || 0) + annualValue;
          }
        });
      });

      return { year, capex, valueByCategory: valueByCategory as any };
    });
    return years;
  }, [financialRows]);

  const handleKpiAlignmentsChange = useCallback(
    async (newAlignments: KPIAlignment[]) => {
      setKpiAlignments(newAlignments);
      try {
        await fetch("/api/scenario-analysis/kpi-alignments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company, financialYear,
            alignments: newAlignments.filter((a) => a.opportunityId && a.kpiId),
          }),
        });
      } catch (err) {
        console.error("Failed to save KPI alignments", err);
      }
    },
    [company, financialYear]
  );

  const lowCount = assets.filter((a) => a.vulnerabilityModifier === "LOW").length;
  const medCount = assets.filter((a) => a.vulnerabilityModifier === "MEDIUM").length;
  const highCount = assets.filter((a) => a.vulnerabilityModifier === "HIGH").length;

  const directOps = assets.filter((a) => a.category === "DIRECT_OPERATIONS").length;
  const upstream = assets.filter((a) => a.category === "UPSTREAM").length;
  const downstream = assets.filter((a) => a.category === "DOWNSTREAM").length;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-[#007a5a]/10 flex items-center justify-center">
              <MapPin size={16} className="text-[#007a5a]" />
            </div>
            <span className="text-xs text-gray-500">Total Assets</span>
          </div>
          <p className="text-2xl font-bold text-[#0f2f4a]">{assets.length}</p>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
              <Shield size={16} className="text-green-600" />
            </div>
            <span className="text-xs text-gray-500">Low Vulnerability</span>
          </div>
          <p className="text-2xl font-bold text-green-600">{lowCount}</p>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
              <AlertTriangle size={16} className="text-amber-600" />
            </div>
            <span className="text-xs text-gray-500">Medium Vulnerability</span>
          </div>
          <p className="text-2xl font-bold text-amber-600">{medCount}</p>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
              <AlertTriangle size={16} className="text-red-600" />
            </div>
            <span className="text-xs text-gray-500">High Vulnerability</span>
          </div>
          <p className="text-2xl font-bold text-red-600">{highCount}</p>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-1 overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-[#007a5a]/[0.08] text-[#007a5a] border border-[#007a5a]/[0.15]"
                    : "text-gray-500 hover:text-[#0f2f4a] hover:bg-gray-50"
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "hazard" && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className={`lg:col-span-2 relative ${editingAsset ? "pointer-events-none" : ""}`}>
              <HazardMap
                assets={assets}
                overlayMode={overlayMode}
                selectedHazards={hazards}
                onOverlayModeChange={(mode) => {
                  setOverlayMode(mode);
                  saveOverlayConfig(mode, mode === "auto" ? [] : hazards);
                }}
                onSelectedHazardsChange={(next) => {
                  setHazards(next);
                  saveOverlayConfig(overlayMode, next);
                }}
              />
            </div>
            <div>
              <ConfigSummary config={config} assetCount={assets.length} onReconfigure={onReconfigure} />
            </div>
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h3 className="text-sm font-semibold text-[#0f2f4a] mb-4">Asset Distribution by Category</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(["DIRECT_OPERATIONS", "UPSTREAM", "DOWNSTREAM"] as const).map((cat) => {
                const count = cat === "DIRECT_OPERATIONS" ? directOps : cat === "UPSTREAM" ? upstream : downstream;
                const catColor = ASSET_CATEGORY_COLORS[cat];
                return (
                  <div key={cat} className="bg-gray-50 rounded-lg p-4 text-center">
                    <p className="text-2xl font-bold text-[#0f2f4a]">{count}</p>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${catColor.bg} ${catColor.text}`}>
                      {ASSET_CATEGORY_LABELS[cat]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {assets.length > 0 && (
            <div className="bg-white rounded-xl border overflow-hidden">
              <div className="p-4 border-b flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0f2f4a]">Asset Inventory</h3>
                <span className="text-xs text-gray-400">{assets.length} records</span>
              </div>
              <div className="max-h-[300px] overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="p-3 text-left text-xs text-gray-500">Asset</th>
                      <th className="p-3 text-left text-xs text-gray-500">Category</th>
                      <th className="p-3 text-left text-xs text-gray-500">Coordinates</th>
                      <th className="p-3 text-left text-xs text-gray-500">Vulnerability</th>
                      <th className="p-3 text-left text-xs text-gray-500">Flood</th>
                      <th className="p-3 text-left text-xs text-gray-500">Cooling</th>
                      <th className="p-3 text-left text-xs text-gray-500">Structure</th>
                      <th className="p-3 text-left text-xs text-gray-500">Emergency</th>
                      <th className="p-3 w-20"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.map((a, i) => {
                      const catColor = ASSET_CATEGORY_COLORS[a.category] || ASSET_CATEGORY_COLORS.DIRECT_OPERATIONS;
                      const vulnColor = VULN_COLORS[a.vulnerabilityModifier] || VULN_COLORS.HIGH;
                      return (
                        <tr key={i} className="border-t hover:bg-gray-50">
                          <td className="p-3 font-medium text-[#0f2f4a]">{a.name}</td>
                          <td className="p-3">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${catColor.bg} ${catColor.text}`}>
                              {ASSET_CATEGORY_LABELS[a.category]}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-gray-500">
                            {a.latitude.toFixed(3)}, {a.longitude.toFixed(3)}
                          </td>
                          <td className="p-3">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${vulnColor.bg} ${vulnColor.text}`}>
                              {a.vulnerabilityModifier}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-gray-600">{RESILIENCE_LABELS[a.resilience.floodDefenses]}</td>
                          <td className="p-3 text-xs text-gray-600">{RESILIENCE_LABELS[a.resilience.coolingCapacity]}</td>
                          <td className="p-3 text-xs text-gray-600">{RESILIENCE_LABELS[a.resilience.structuralRating]}</td>
                          <td className="p-3 text-xs text-gray-600">{RESILIENCE_LABELS[a.resilience.emergencyProtocol]}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => openEdit(a)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                                title="Edit asset"
                              >
                                <Pencil size={13} />
                              </button>
                              {deleteConfirmIdx === i ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => confirmDelete(i)}
                                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors text-[10px] font-semibold"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    onClick={() => setDeleteConfirmIdx(null)}
                                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 transition-colors"
                                  >
                                    <X size={13} />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => { setDeleteConfirmIdx(i); }}
                                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                  title="Delete asset"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {assets.length > 0 && (
            <PerAssetHazardExposure assets={assets} selectedHazards={hazards} />
          )}

          {/* Edit Asset Modal */}
          {editingAsset && (
            <div className="fixed inset-0 z-[9999] bg-black/30 flex items-center justify-center">
              <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#0f2f4a]">Edit Asset</h3>
                  <button onClick={() => setEditingAsset(null)} className="text-gray-400 hover:text-gray-600">
                    <X size={16} />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="text-[10px] text-gray-500 font-medium">Asset Name</label>
                    <input
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm text-black mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-500 font-medium">Latitude</label>
                    <input
                      type="number" step="any"
                      value={editForm.latitude}
                      onChange={(e) => setEditForm({ ...editForm, latitude: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm text-black mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-500 font-medium">Longitude</label>
                    <input
                      type="number" step="any"
                      value={editForm.longitude}
                      onChange={(e) => setEditForm({ ...editForm, longitude: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm text-black mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-500 font-medium">Category</label>
                    <select
                      value={editForm.category}
                      onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm text-black mt-1 bg-white"
                    >
                      {(Object.entries(ASSET_CATEGORY_LABELS) as [string, string][]).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-500 font-medium">Description</label>
                    <input
                      value={editForm.description}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm text-black mt-1"
                    />
                  </div>
                </div>

                {/* Resilience fields */}
                <div>
                  <label className="text-[10px] text-gray-500 font-medium mb-1 block">Resilience Parameters</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(["floodDefenses", "coolingCapacity", "structuralRating", "emergencyProtocol"] as const).map((field) => (
                      <div key={field}>
                        <span className="text-[9px] text-gray-400 capitalize block mb-0.5">
                          {field === "floodDefenses" ? "Flood" : field === "coolingCapacity" ? "Cooling" : field === "structuralRating" ? "Structure" : "Emergency"}
                        </span>
                        <select
                          value={editForm[field]}
                          onChange={(e) => setEditForm({ ...editForm, [field]: e.target.value })}
                          className="w-full border rounded px-2 py-1 text-[10px] text-black bg-white"
                        >
                          {(["NONE", "LOW", "MEDIUM", "HIGH"] as const).map((lvl) => (
                            <option key={lvl} value={lvl}>{RESILIENCE_LABELS[lvl]}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Enhanced fields */}
                <EnhancedAssetForm
                  replacementValue={editForm.replacementValue ? Number(editForm.replacementValue) : undefined}
                  dailyRevenueAtRisk={editForm.dailyRevenueAtRisk ? Number(editForm.dailyRevenueAtRisk) : undefined}
                  businessInterruptionValue={editForm.businessInterruptionValue ? Number(editForm.businessInterruptionValue) : undefined}
                  constructionYear={editForm.constructionYear ? Number(editForm.constructionYear) : undefined}
                  buildingStandard={editForm.buildingStandard || undefined}
                  equipmentElevation={editForm.equipmentElevation || undefined}
                  existingMitigations={editForm.existingMitigations as any}
                  energySourceDependency={editForm.energySourceDependency as any || undefined}
                  onChange={(fields) => {
                    const f = fields as Record<string, any>;
                    if (f.replacementValue !== undefined) setEditForm((prev) => ({ ...prev, replacementValue: String(f.replacementValue) }));
                    if (f.dailyRevenueAtRisk !== undefined) setEditForm((prev) => ({ ...prev, dailyRevenueAtRisk: String(f.dailyRevenueAtRisk) }));
                    if (f.businessInterruptionValue !== undefined) setEditForm((prev) => ({ ...prev, businessInterruptionValue: String(f.businessInterruptionValue) }));
                    if (f.constructionYear !== undefined) setEditForm((prev) => ({ ...prev, constructionYear: String(f.constructionYear) }));
                    if (f.buildingStandard !== undefined) setEditForm((prev) => ({ ...prev, buildingStandard: f.buildingStandard }));
                    if (f.equipmentElevation !== undefined) setEditForm((prev) => ({ ...prev, equipmentElevation: f.equipmentElevation }));
                    if (f.existingMitigations !== undefined) setEditForm((prev) => ({ ...prev, existingMitigations: f.existingMitigations }));
                    if (f.energySourceDependency !== undefined) setEditForm((prev) => ({ ...prev, energySourceDependency: f.energySourceDependency }));
                  }}
                />

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button
                    onClick={() => setEditingAsset(null)}
                    className="px-4 py-2 text-xs text-gray-500 hover:text-[#0f2f4a]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveAssetEdit}
                    disabled={editSaving || !editForm.name || !editForm.latitude || !editForm.longitude}
                    className="bg-[#007a5a] text-white rounded-lg px-4 py-2 text-xs font-medium hover:bg-[#00634d] disabled:opacity-50"
                  >
                    {editSaving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === "risk" && (
        <>
          {risksError && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
              <AlertCircle size={14} className="text-red-500 flex-shrink-0" />
              <p className="text-xs text-red-700">{risksError}</p>
            </div>
          )}
          {risksLoading ? (
            <div className="text-center py-12 text-sm text-gray-400">Loading transition risks...</div>
          ) : (
            <TransitionRiskLibrary
              company={company}
              financialYear={financialYear}
              risks={risks}
              onRisksChange={handleRisksChange}
            />
          )}
        </>
      )}

      {activeTab === "quant" && (
        <>
          {quantsError && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
              <AlertCircle size={14} className="text-red-500 flex-shrink-0" />
              <p className="text-xs text-red-700">{quantsError}</p>
            </div>
          )}
          {quantsLoading ? (
            <div className="text-center py-12 text-sm text-gray-400">Loading risk assessments...</div>
          ) : (
            <RiskQuantificationTable
              materialRisks={materialRisks}
              quantifications={quantifications}
              timeHorizons={config.timeHorizons}
              company={company}
              financialYear={financialYear}
              onQuantChange={handleQuantChange}
            />
          )}
        </>
      )}

      {activeTab === "physical" && (
        <>
          {physicalError && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
              <AlertCircle size={14} className="text-red-500 flex-shrink-0" />
              <p className="text-xs text-red-700">{physicalError}</p>
            </div>
          )}
          {physicalLoading ? (
            <div className="text-center py-12 text-sm text-gray-400">Loading physical risk data...</div>
          ) : (
            <div className="space-y-6">
              {/* Financial Flow Widget (always visible) */}
              <FinancialFlowWidget
                totalAssetValue={totalAssetValue}
                totalClimateImpact={totalClimateImpact}
                capexAdaptationGap={capexGap}
                onAssetValueChange={handleAssetValueChange}
                onCapexGapChange={handleCapexGapChange}
              />

              {/* Sub-tabs: Hazard Breakdown | Vulnerability Matrix | ACS H×E×V Engine */}
              <div className="border-b border-gray-200">
                <div className="flex gap-0">
                  <button
                    onClick={() => setPhysicalSubTab("hazard")}
                    className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                      physicalSubTab === "hazard"
                        ? "border-[#007a5a] text-[#007a5a]"
                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    Hazard Breakdown
                  </button>
                  <button
                    onClick={() => setPhysicalSubTab("vulnerability")}
                    className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                      physicalSubTab === "vulnerability"
                        ? "border-[#007a5a] text-[#007a5a]"
                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    Vulnerability Matrix
                  </button>
                  <button
                    onClick={() => setPhysicalSubTab("hev")}
                    className={`flex items-center gap-1.5 px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                      physicalSubTab === "hev"
                        ? "border-[#007a5a] text-[#007a5a]"
                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <Layers size={14} />
                    ACS H×E×V Engine
                  </button>
                </div>
              </div>

              {physicalSubTab === "hazard" && (
                <HazardBreakdownCharts perilImpacts={perilImpacts} totalImpact={totalClimateImpact} />
              )}

              {physicalSubTab === "vulnerability" && (
                <VulnerabilityMatrix
                  matrix={vulnMatrix}
                  onCellChange={handleVulnCellChange}
                />
              )}

              {physicalSubTab === "hev" && (
                <PhysicalRiskHEVPanel company={company} financialYear={financialYear} />
              )}

              {/* Resilience Evaluation (always visible) */}
              <ResilienceEvaluation
                data={resilienceEval}
                onChange={setResilienceEval}
                onSave={saveResilience}
                saving={resilienceSaving}
              />
            </div>
          )}
        </>
      )}

      {activeTab === "opportunity" && (
        <>
          {opportunityError && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
              <AlertCircle size={14} className="text-red-500 flex-shrink-0" />
              <p className="text-xs text-red-700">{opportunityError}</p>
            </div>
          )}
          {/* Sub-tab Bar */}
          <div className="border-b border-gray-200">
            <div className="flex gap-0">
              {OPPORTUNITY_SUB_TABS.map((sub) => (
                <button
                  key={sub.key}
                  onClick={() => setOpportunitySubTab(sub.key)}
                  className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                    opportunitySubTab === sub.key
                      ? "border-[#007a5a] text-[#007a5a]"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-tab Content */}
          {opportunitySubTab === "sandbox" && (
            <>
              {opportunityLoading ? (
                <div className="text-center py-12 text-sm text-gray-400">Loading opportunity data...</div>
              ) : (
                <OpportunityMappingCanvas
                  materialRisks={materialRisks}
                  mappings={opportunityMappings}
                  onMappingsChange={handleOpportunityMappingsChange}
                />
              )}
            </>
          )}

          {opportunitySubTab === "financial" && (
            <>
              {financialLoading ? (
                <div className="text-center py-12 text-sm text-gray-400">Loading financial modeler...</div>
              ) : (
                <FinancialModeler
                  rows={financialRows}
                  mappedOpportunities={opportunityMappings}
                  onRowsChange={handleFinancialRowsChange}
                  selectedScenario={financialScenario}
                  onScenarioChange={(sid) => {
                    setFinancialScenario(sid);
                    financialScenarioRef.current = sid;
                    fetchFinancialModeler();
                  }}
                  availableScenarios={config.selectedScenarios}
                />
              )}
            </>
          )}

          {opportunitySubTab === "roadmap" && (
            <>
              {roadmapLoading ? (
                <div className="text-center py-12 text-sm text-gray-400">Loading value roadmap...</div>
              ) : (
                <div className="space-y-6">
                  {/* Executive KPI Ribbon */}
                  <ExecutiveKPIRibbon
                    totalCapex={totalCapex}
                    totalValueCreated={totalValueCreated}
                    avgPaybackYears={avgPaybackYears}
                  />

                  {/* Cumulative Value Chart */}
                  <CumulativeValueChart projections={projections} />

                  {/* Transition Plan Linker */}
                  <TransitionPlanLinker
                    mappedOpportunities={opportunityMappings.filter((m) => m.mappedRiskId)}
                    alignments={kpiAlignments}
                    onAlignmentsChange={handleKpiAlignmentsChange}
                  />
                </div>
              )}
            </>
          )}
        </>
      )}

      {activeTab === "ngfs" && (
        <NGFSDataPanel company={company} financialYear={financialYear} />
      )}

      {activeTab === "auto-tr" && (
        <TransitionRiskAutoCalc company={company} financialYear={financialYear} />
      )}

      {activeTab === "credit" && (
        <CreditMetricsPanel company={company} financialYear={financialYear} />
      )}

      {activeTab === "cvar" && (
        <ClimateVaRDashboard company={company} financialYear={financialYear} />
      )}

      {activeTab === "mc" && (
        <MonteCarloPanel company={company} financialYear={financialYear} />
      )}

      {activeTab === "copula" && (
        <CopulaCorrelationPanel />
      )}

      {activeTab === "icaap" && (
        <ICAAPCapitalPanel company={company} financialYear={financialYear} />
      )}

      {activeTab === "erm" && (
        <>
          {ermLoading ? (
            <div className="text-center py-12 text-sm text-gray-400">Loading ERM integration...</div>
          ) : (
            <ERMIntegration
              materialRisks={materialRisks}
              quantifications={quantifications}
              entries={ermEntries}
              onEntriesChange={handleERMEntriesChange}
              selectedScenarios={config.selectedScenarios}
              perilImpacts={perilImpacts}
            />
          )}
        </>
      )}

      {activeTab === "summary" && (
        <>
          {execLoading ? (
            <div className="text-center py-12 text-sm text-gray-400">Loading executive summary...</div>
          ) : (
            <ExecutiveSummary
              config={config}
              materialRisks={materialRisks}
              quantifications={quantifications}
              opportunityMappings={opportunityMappings}
              financialRows={financialRows}
              assumptions={execAssumptions}
              onAssumptionsChange={handleExecAssumptionsChange}
              company={company}
              financialYear={financialYear}
            />
          )}
        </>
      )}

      {activeTab === "registers" && (
        <>
          {roLoading ? (
            <div className="text-center py-12 text-sm text-gray-400">Loading risk & opportunity registers...</div>
          ) : (
            <RisksOpportunitiesSummary
              materialRisks={materialRisks}
              quantifications={quantifications}
              perilImpacts={perilImpacts}
              totalClimateImpact={totalClimateImpact}
              opportunityMappings={opportunityMappings}
              financialRows={financialRows}
              readinessMap={readinessMap}
              onReadinessChange={handleReadinessChange}
            />
          )}
        </>
      )}
    </div>
  );
}
