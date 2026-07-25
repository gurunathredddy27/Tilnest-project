"use client";

import { useState, useCallback, useRef } from "react";
import type {
  TransitionRisk,
  TransitionRiskCategory,
  TransitionRiskZone,
  AssetCategory,
} from "@/lib/ghg/scenario-analysis/types";
import {
  TRANSITION_RISK_CATEGORY_LABELS,
  TRANSITION_RISK_CATEGORY_COLORS,
  TRANSITION_RISK_ZONE_LABELS,
  ASSET_CATEGORY_LABELS,
  ASSET_CATEGORY_COLORS,
} from "@/lib/ghg/scenario-analysis/constants";
import { GripVertical, Plus, X, Search, Trash2 } from "lucide-react";

type Props = {
  company: string;
  financialYear: string;
  risks: TransitionRisk[];
  onRisksChange: (risks: TransitionRisk[]) => void;
};

const ZONES: TransitionRiskZone[] = ["MATERIAL", "RECOMMENDED", "LIBRARY"];

const ZONE_STYLES: Record<TransitionRiskZone, { border: string; bg: string; headerBg: string }> = {
  MATERIAL: { border: "border-[#007a5a]", bg: "bg-[#007a5a]/[0.03]", headerBg: "bg-[#007a5a]/10" },
  RECOMMENDED: { border: "border-blue-300", bg: "bg-blue-50/50", headerBg: "bg-blue-100" },
  LIBRARY: { border: "border-gray-200", bg: "bg-gray-50", headerBg: "bg-gray-100" },
};

function RiskCard({
  risk,
  onDragStart,
  onRemove,
  isLibrary,
}: {
  risk: TransitionRisk;
  onDragStart: (e: React.DragEvent, risk: TransitionRisk) => void;
  onRemove?: () => void;
  isLibrary?: boolean;
}) {
  const catColor = TRANSITION_RISK_CATEGORY_COLORS[risk.category];

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, risk)}
      className={`border rounded-lg p-3 bg-white cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow group ${catColor.border}`}
    >
      <div className="flex items-start gap-2">
        <GripVertical size={14} className="text-gray-300 mt-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${catColor.bg} ${catColor.text}`}>
              {TRANSITION_RISK_CATEGORY_LABELS[risk.category]}
            </span>
            {risk.isCustom && (
              <span className="rounded-full px-1.5 py-0.5 text-[9px] font-medium bg-gray-100 text-gray-500">
                Custom
              </span>
            )}
          </div>
          <p className="text-xs font-semibold text-[#0f2f4a] leading-tight">{risk.name}</p>
          <p className="text-[10px] text-gray-500 mt-1 line-clamp-2">{risk.description}</p>
          <div className="flex flex-wrap gap-1 mt-2">
            {risk.applicableTo.map((cat) => {
              const cc = ASSET_CATEGORY_COLORS[cat];
              return (
                <span key={cat} className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${cc.bg} ${cc.text}`}>
                  {ASSET_CATEGORY_LABELS[cat]}
                </span>
              );
            })}
          </div>
        </div>
        {onRemove && !isLibrary && (
          <button
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="text-gray-300 hover:text-red-500 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

function DropZone({
  zone,
  risks,
  onDrop,
  onRemove,
  onDragStart,
  search,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
}: {
  zone: TransitionRiskZone;
  risks: TransitionRisk[];
  onDrop: (e: React.DragEvent, zone: TransitionRiskZone) => void;
  onRemove: (id: string) => void;
  onDragStart: (e: React.DragEvent, risk: TransitionRisk) => void;
  search?: string;
  onSearchChange?: (v: string) => void;
  categoryFilter?: string;
  onCategoryFilterChange?: (v: string) => void;
}) {
  const [dragOver, setDragOver] = useState(false);
  const zoneStyle = ZONE_STYLES[zone];

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); onDrop(e, zone); }}
      className={`border-2 rounded-xl overflow-hidden transition-all ${
        dragOver ? `${zoneStyle.border} ring-2 ring-offset-1` : "border-gray-200"
      } ${zoneStyle.bg}`}
    >
      <div className={`px-4 py-3 ${zoneStyle.headerBg} flex items-center justify-between`}>
        <div>
          <h4 className="text-sm font-semibold text-[#0f2f4a]">{TRANSITION_RISK_ZONE_LABELS[zone]}</h4>
          <p className="text-[10px] text-gray-500">{risks.length} risk{risks.length !== 1 ? "s" : ""}</p>
        </div>
        {zone === "LIBRARY" && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={12} className="absolute left-2 top-1.5 text-gray-400" />
              <input
                value={search || ""}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Search risks..."
                className="border rounded-lg pl-7 pr-2 py-1 text-xs text-black bg-white w-40"
              />
            </div>
            <select
              value={categoryFilter || ""}
              onChange={(e) => onCategoryFilterChange?.(e.target.value)}
              className="border rounded-lg px-2 py-1 text-xs text-black bg-white"
            >
              <option value="">All Categories</option>
              {Object.entries(TRANSITION_RISK_CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="p-3 min-h-[120px] max-h-[400px] overflow-y-auto">
        {risks.length === 0 ? (
          <div className="text-center text-xs text-gray-400 py-8">
            {zone === "LIBRARY" ? "No risks match your filters" : "Drag risks here from the library"}
          </div>
        ) : (
          <div className="space-y-2">
            {risks.map((r) => (
              <RiskCard
                key={r._id || r.riskId}
                risk={r}
                onDragStart={onDragStart}
                onRemove={zone !== "LIBRARY" ? () => onRemove(r._id || r.riskId) : undefined}
                isLibrary={zone === "LIBRARY"}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TransitionRiskLibrary({ company, financialYear, risks, onRisksChange }: Props) {
  const [librarySearch, setLibrarySearch] = useState("");
  const [libraryCategory, setLibraryCategory] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [customForm, setCustomForm] = useState({
    name: "",
    category: "POLICY" as TransitionRiskCategory,
    description: "",
    applicableTo: ["DIRECT_OPERATIONS"] as AssetCategory[],
  });
  const draggedRisk = useRef<TransitionRisk | null>(null);

  const libraryRisks = risks.filter((r) => r.zone === "LIBRARY");
  const materialRisks = risks.filter((r) => r.zone === "MATERIAL");
  const recommendedRisks = risks.filter((r) => r.zone === "RECOMMENDED");

  const filteredLibrary = libraryRisks.filter((r) => {
    const matchSearch = !librarySearch || r.name.toLowerCase().includes(librarySearch.toLowerCase()) || r.description.toLowerCase().includes(librarySearch.toLowerCase());
    const matchCat = !libraryCategory || r.category === libraryCategory;
    return matchSearch && matchCat;
  });

  const handleDragStart = useCallback((e: React.DragEvent, risk: TransitionRisk) => {
    draggedRisk.current = risk;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", risk.riskId);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, targetZone: TransitionRiskZone) => {
    const risk = draggedRisk.current;
    if (!risk) return;
    draggedRisk.current = null;

    if (risk.zone === targetZone) return;

    const existing = risks.find((r) => r.riskId === risk.riskId);
    if (existing) {
      const updated = risks.map((r) =>
        r.riskId === risk.riskId ? { ...r, zone: targetZone, updatedAt: new Date() } : r
      );
      onRisksChange(updated);
    } else {
      const newRisk: TransitionRisk = {
        ...risk,
        _id: undefined,
        company,
        financialYear,
        zone: targetZone,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      onRisksChange([...risks, newRisk]);
    }
  }, [risks, company, financialYear, onRisksChange]);

  const handleRemove = useCallback((riskId: string) => {
    onRisksChange(risks.filter((r) => r.riskId !== riskId));
  }, [risks, onRisksChange]);

  const addCustomRisk = () => {
    if (!customForm.name) return;
    const newRisk: TransitionRisk = {
      riskId: `CUSTOM-${Date.now()}`,
      name: customForm.name,
      category: customForm.category,
      description: customForm.description,
      applicableTo: customForm.applicableTo,
      company,
      financialYear,
      zone: "MATERIAL",
      isCustom: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    onRisksChange([...risks, newRisk]);
    setCustomForm({ name: "", category: "POLICY", description: "", applicableTo: ["DIRECT_OPERATIONS"] });
    setShowAddModal(false);
  };

  const toggleApplicableTo = (cat: AssetCategory) => {
    setCustomForm((prev) => ({
      ...prev,
      applicableTo: prev.applicableTo.includes(cat)
        ? prev.applicableTo.filter((c) => c !== cat)
        : [...prev.applicableTo, cat],
    }));
  };

  return (
    <div className="space-y-4">
      {/* Persistent Add Custom Risk Button */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-[#0f2f4a]">Transition Risk Identification</h3>
          <p className="text-xs text-gray-500">Drag risks between zones to classify them by materiality</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-[#007a5a] text-white rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-[#00694d]"
        >
          <Plus size={16} /> Add Custom Risk
        </button>
      </div>

      {/* Three Drop Zones */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <DropZone
          zone="MATERIAL"
          risks={materialRisks}
          onDrop={handleDrop}
          onRemove={handleRemove}
          onDragStart={handleDragStart}
        />
        <DropZone
          zone="RECOMMENDED"
          risks={recommendedRisks}
          onDrop={handleDrop}
          onRemove={handleRemove}
          onDragStart={handleDragStart}
        />
        <DropZone
          zone="LIBRARY"
          risks={filteredLibrary}
          onDrop={handleDrop}
          onRemove={handleRemove}
          onDragStart={handleDragStart}
          search={librarySearch}
          onSearchChange={setLibrarySearch}
          categoryFilter={libraryCategory}
          onCategoryFilterChange={setLibraryCategory}
        />
      </div>

      {/* Add Custom Risk Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#0f2f4a]">Add Custom Risk</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <input
              value={customForm.name}
              onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })}
              placeholder="Risk name"
              className="w-full border rounded-lg px-3 py-2 text-sm text-black"
            />

            <select
              value={customForm.category}
              onChange={(e) => setCustomForm({ ...customForm, category: e.target.value as TransitionRiskCategory })}
              className="w-full border rounded-lg px-3 py-2 text-sm text-black"
            >
              {Object.entries(TRANSITION_RISK_CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>

            <textarea
              value={customForm.description}
              onChange={(e) => setCustomForm({ ...customForm, description: e.target.value })}
              placeholder="Description"
              rows={3}
              className="w-full border rounded-lg px-3 py-2 text-sm text-black placeholder:text-gray-400"
            />

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Applicable to:</label>
              <div className="flex gap-2">
                {(["DIRECT_OPERATIONS", "UPSTREAM", "DOWNSTREAM"] as AssetCategory[]).map((cat) => {
                  const selected = customForm.applicableTo.includes(cat);
                  const cc = ASSET_CATEGORY_COLORS[cat];
                  return (
                    <button
                      key={cat}
                      onClick={() => toggleApplicableTo(cat)}
                      className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                        selected ? `${cc.bg} ${cc.text} border-current` : "bg-white text-gray-500 border-gray-200"
                      }`}
                    >
                      {ASSET_CATEGORY_LABELS[cat]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="border rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={addCustomRisk}
                disabled={!customForm.name}
                className="bg-[#007a5a] text-white rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                Add Risk
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
