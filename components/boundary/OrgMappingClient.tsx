"use client";

import BoundaryTreePanel from "./BoundaryTreePanel";
import NodeInspectorPanel from "./NodeInspectorPanel";
import { useEffect, useState } from "react";
import { useCompany } from "@/context/CompanyContext";
import { useRouter } from "next/navigation";
import { TreeNode, ControlType } from "@/components/boundary/boundaryTypes";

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

export default function OrgMappingClient() {
  const { company } = useCompany();
  const router = useRouter();

  const [tree, setTree] = useState<TreeNode[]>([]);
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null);

  const [consolidation, setConsolidation] =
    useState<ControlType>("Operational Control");

  const [userEmail, setUserEmail] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const handleSaveBoundary = () => {
    router.push("/dashboard/client");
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
    const email = localStorage.getItem("userEmail") || "";
    setUserEmail(email);

    if (!email || !company) return;

    const loadBoundary = async () => {
      const res = await fetch(`/api/org-boundary?company=${encodeURIComponent(company)}`)
      const data = await res.json();

      setLoading(false);

      if (data.success && data.boundary && data.boundary.tree?.length > 0) {
        setTree(data.boundary.tree);
        setConsolidation(data.boundary.consolidation || "Operational Control");
        setSelectedNode(data.boundary.tree[0]);
      } else {
        setShowSetup(true);
      }
    };

    loadBoundary();
  }, [company]);

  if (loading) {
    return (
      <main className="h-screen flex items-center justify-center bg-white text-[#0f2f4a]">
        <p className="text-[14px] text-gray-500">Loading boundary...</p>
      </main>
    );
  }

  if (showSetup) {
    return (
      <main className="h-screen flex items-center justify-center bg-white text-[#0f2f4a]">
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
    <main className="h-screen bg-white text-[#0f2f4a] overflow-hidden">
      <div className="grid grid-cols-2 h-full border">
        <div className="h-full">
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
        </div>

        {selectedNode ? (
          <NodeInspectorPanel
            selectedNode={selectedNode}
            setSelectedNode={setSelectedNode}
            tree={tree}
            setTree={setTree}
            onSave={handleSaveBoundary}
            isEditing={isEditing}
            setIsEditing={setIsEditing}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 text-[14px]">
            <p>Select a node to view details</p>

            {saveMessage && (
              <p className="text-xs text-red-500 mt-3">{saveMessage}</p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}