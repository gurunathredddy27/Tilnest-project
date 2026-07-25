"use client";

import { useState, useEffect } from "react";
import { useCompany } from "@/context/CompanyContext";
import BoundaryTreePanel from "./BoundaryTreePanel";
import NodeInspectorPanel from "./NodeInspectorPanel";
import { initialTree, TreeNode, ControlType } from "@/components/boundary/boundaryTypes";

const CONSOLIDATION_OPTIONS: { value: ControlType; label: string; desc: string }[] = [
  {
    value: "Operational Control",
    label: "Operational Control",
    desc: "Boundary includes operations where the company has authority to introduce and implement policies.",
  },
  {
    value: "Financial Control",
    label: "Financial Control",
    desc: "Boundary includes entities where the company has financial control through majority ownership.",
  },
  {
    value: "Equity Share",
    label: "Equity Share",
    desc: "Boundary includes entities proportional to the company's ownership percentage.",
  },
];

export default function GlobalBoundaryBuilder() {
  const { company } = useCompany();
  const [tree, setTree] = useState<TreeNode[]>(initialTree || []);
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(
    initialTree?.[0] || null
  );
  const [consolidation, setConsolidation] =
    useState<ControlType>("Financial Control");
  const [saved, setSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [loading, setLoading] = useState(true);

  const handleSaved = () => {
    setSaved(true);

    setTimeout(() => {
      setSaved(false);
    }, 2500);
  };

  const handleStartSetup = () => {
    const defaultNode: TreeNode = {
      id: Date.now().toString(),
      name: "New Parent Company",
      type: "Parent",
      location: "",
      sector: "",
      control: consolidation,
      expanded: true,
      children: [],
    };

    setTree([defaultNode]);
    setSelectedNode(defaultNode);
    setShowSetup(false);
  };

useEffect(() => {
  const reportingYear = localStorage.getItem("reportingYear");

  if (!company) return;

  const load = async () => {
    const res = await fetch(
      `/api/org-boundary?company=${encodeURIComponent(company)}&reportingYear=${reportingYear}`
    );

    const data = await res.json();

    setLoading(false);

    if (data.success && data.boundary?.tree) {
      setTree([...data.boundary.tree]);
      setSelectedNode(data.boundary.tree[0] || null);
      setConsolidation(data.boundary.consolidation || "Operational Control");
    } else {
      setShowSetup(true);
    }
  };

  load();
}, [company]);

  if (loading) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center bg-white text-[#111827]">
        <p className="text-[14px] text-gray-500">Loading boundary...</p>
      </main>
    );
  }

  if (showSetup) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center bg-white text-[#0f2f4a]">
        <div className="w-full max-w-[520px] px-6">
          <h2 className="text-[22px] font-bold mb-2">Global Consolidation Approach</h2>
          <p className="text-[13px] text-gray-500 mb-6">
            Select how your organization defines its boundary before building the hierarchy tree.
          </p>

          <div className="space-y-3">
            {CONSOLIDATION_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`block border rounded-lg p-4 cursor-pointer transition ${
                  consolidation === opt.value
                    ? "border-[#009b63] bg-[#e9fbf1]"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="consolidation"
                    value={opt.value}
                    checked={consolidation === opt.value}
                    onChange={() => setConsolidation(opt.value)}
                    className="mt-1 accent-[#009b63]"
                  />
                  <div>
                    <div className="text-[14px] font-semibold">{opt.label}</div>
                    <div className="text-[12px] text-gray-500 mt-0.5">{opt.desc}</div>
                  </div>
                </div>
              </label>
            ))}
          </div>

          <button
            type="button"
            onClick={handleStartSetup}
            className="mt-6 w-full h-[38px] bg-[#009b63] text-white rounded text-[13px] font-semibold"
          >
            Start Building Boundary
          </button>
        </div>
      </main>
    );
  }

return (
    <main className="min-h-screen w-full overflow-y-auto bg-white text-[#111827]">
      {saved && (
        <div className="mx-4 mt-4 rounded-md border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700">
          Organization boundary saved successfully.
        </div>
      )}

      <div className="h-full grid grid-cols-[1fr_1fr]">
        <BoundaryTreePanel
          tree={tree}
          setTree={setTree}
          selectedNode={selectedNode}
          setSelectedNode={setSelectedNode}
          consolidation={consolidation}
          setConsolidation={setConsolidation}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
        />

        <NodeInspectorPanel
          selectedNode={selectedNode}
          setSelectedNode={setSelectedNode}
          tree={tree}
          setTree={setTree}
          onSave={handleSaved}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
        />
      </div>
    </main>
  );
}