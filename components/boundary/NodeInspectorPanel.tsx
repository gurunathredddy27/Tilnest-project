"use client";

import { Dispatch, SetStateAction, useState } from "react";
import { useCompany } from "@/context/CompanyContext";
import { Trash2 } from "lucide-react";
import { TreeNode, ControlType } from "./boundaryTypes";

type Props = {
  selectedNode: TreeNode | null;
  setSelectedNode: Dispatch<SetStateAction<TreeNode | null>>;
  tree?: TreeNode[];
  setTree: Dispatch<SetStateAction<TreeNode[]>>;
  onSave: () => void;
  isEditing: boolean;
  setIsEditing: Dispatch<SetStateAction<boolean>>;
};

export default function NodeInspectorPanel({
  selectedNode,
  setSelectedNode,
  tree = [],
  setTree,
  onSave,
  isEditing,
  setIsEditing,
}: Props) {
  const { company } = useCompany();
  // const [ownershipPercentage, setOwnershipPercentage] = useState(25);

  if (!selectedNode) {
    return (
      <aside className="h-full overflow-y-auto">
        <div className="h-[48px] flex items-center px-4 border-b">
          <h2 className="text-[18px] font-semibold">Node Details</h2>
        </div>

        <div className="p-5 text-sm text-gray-500">
          Select a node from the organization tree to view or edit details.
        </div>
      </aside>
    );
  }

  const updateNodeInTree = (nodes: TreeNode[], updated: TreeNode): TreeNode[] => {
    return nodes.map((node) => {
      if (node.id === updated.id) return updated;

      return {
        ...node,
        children: node.children
          ? updateNodeInTree(node.children, updated)
          : [],
      };
    });
  };

  const deleteNodeFromTree = (nodes: TreeNode[], id: string): TreeNode[] => {
    return nodes
      .filter((n) => n.id !== id)
      .map((n) => ({
        ...n,
        children: n.children ? deleteNodeFromTree(n.children, id) : [],
      }));
  };

  const validateTree = (nodes: TreeNode[]): boolean => {
    for (const node of nodes) {
      if (!node.name?.trim()) return false;
      if (!node.location?.trim()) return false;

      if (node.children?.length) {
        if (!validateTree(node.children)) return false;
      }
    }
    return true;
  };

  const syncNode = (node: TreeNode) => {
    setSelectedNode(node);
    setTree((prev) => updateNodeInTree(prev, node));
  };

  const handleSave = async () => {
    const safeTree = Array.isArray(tree) ? tree : [];

    if (!validateTree(safeTree)) {
      alert("Please fill all required fields before saving");
      return;
    }

    const reportingYear = localStorage.getItem("reportingYear") || "";
    const userEmail = localStorage.getItem("userEmail") || "";

    const res = await fetch("/api/org-boundary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company,
        reportingYear,
        consolidation: selectedNode?.control || "Operational Control",
        tree: safeTree,
        userEmail,
      }),
    });

    const data = await res.json();

    if (data.success) {
      setIsEditing(false);
      document.cookie = "orgMappingCompleted=true; path=/";
      document.cookie = "onboardingCompleted=true; path=/";
      onSave();
    }
  };

  const handleDelete = () => {
    const confirmDelete = window.confirm(
      `Delete ${selectedNode.name}? This will also delete child nodes.`
    );

    if (!confirmDelete) return;

    const safeTree = Array.isArray(tree) ? tree : [];
    setTree(deleteNodeFromTree(safeTree, selectedNode.id));
    setSelectedNode(null);
  };

  const typeLabel = (t: string) => {
    switch (t) {
      case "Parent": return "Parent Company";
      case "Subsidiary": return "Subsidiary";
      case "Facility": return "Facility";
      case "Asset": return "Asset";
      default: return t;
    }
  };

  const fieldsByType = () => {
    const type = selectedNode.type;

    const typeSelect = (
      <div key="type">
        <label className="text-[12px] font-medium block mb-1">Node Type</label>
        <select
          disabled={!isEditing}
          className="w-full border rounded h-[32px] px-3 text-[13px]"
          value={type}
          onChange={(e) =>
            syncNode({ ...selectedNode, type: e.target.value as TreeNode["type"] })
          }
        >
          <option value="Parent">Parent Company</option>
          <option value="Subsidiary">Subsidiary</option>
          <option value="Facility">Facility</option>
          <option value="Asset">Asset</option>
        </select>
      </div>
    );

    const nameField = (
      <div key="name">
        <label className="text-[12px] font-medium block mb-1">Name</label>
        <input
          disabled={!isEditing}
          className="w-full border rounded h-[32px] px-3 text-[13px]"
          value={selectedNode.name}
          onChange={(e) => syncNode({ ...selectedNode, name: e.target.value })}
        />
      </div>
    );

    const locationField = (
      <div key="location">
        <label className="text-[12px] font-medium block mb-1">Location / Address</label>
        <input
          disabled={!isEditing}
          className="w-full border rounded h-[32px] px-3 text-[13px]"
          value={selectedNode.location}
          onChange={(e) => syncNode({ ...selectedNode, location: e.target.value })}
        />
      </div>
    );

    const sectorField = (
      <div key="sector" className="mt-2">
        <label className="text-[14px] font-semibold block">Primary Activity / Sector</label>
        <textarea
          disabled={!isEditing}
          className="w-full border rounded-md min-h-[70px] px-2 py-2 text-[12px] mt-2"
          value={selectedNode.sector}
          onChange={(e) => syncNode({ ...selectedNode, sector: e.target.value })}
        />
      </div>
    );

    const base = [typeSelect, nameField, locationField];

    switch (type) {
      case "Parent":
        return [
          ...base,
          <div key="control">
            <label className="text-[14px] font-semibold block mb-3">Control Approach</label>
            <select
              disabled
              className="w-full border rounded h-[34px] px-3 text-[13px] bg-gray-50 text-gray-500"
              value={selectedNode.control || "Operational Control"}
            >
              <option>Operational Control</option>
              <option>Financial Control</option>
              <option>Equity Share</option>
            </select>
            <p className="text-[11px] text-gray-400 mt-1">Set globally during initial setup.</p>
          </div>,
          sectorField,
        ];

      case "Subsidiary":
        return [
          ...base,
          <div key="ownership">
            <label className="text-[12px] font-medium block mb-1">Ownership %</label>
            <input
              type="number"
              min={0}
              max={100}
              disabled={!isEditing}
              className="w-full border rounded h-[32px] px-3 text-[13px]"
              value={selectedNode.ownership ?? ""}
              onChange={(e) =>
                syncNode({ ...selectedNode, ownership: e.target.value })
              }
            />
          </div>,
          <div key="control">
            <label className="text-[14px] font-semibold block mb-3">Control Approach</label>
            <select
              disabled={!isEditing}
              className="w-full border rounded h-[34px] px-3 text-[13px]"
              value={selectedNode.control || "Operational Control"}
              onChange={(e) =>
                syncNode({
                  ...selectedNode,
                  control: e.target.value as ControlType,
                })
              }
            >
              <option>Operational Control</option>
              <option>Financial Control</option>
              <option>Equity Share</option>
            </select>
          </div>,
          sectorField,
        ];

      case "Facility":
        return [...base, sectorField];

      case "Asset":
        return base;
    }
  };

  return (
    <aside className="h-full overflow-y-auto">
      <div className="h-[48px] flex items-center px-4 border-b">
        <h2 className="text-[18px] font-semibold">Node Details</h2>
        <span className="ml-auto text-[11px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
          {typeLabel(selectedNode.type)}
        </span>
      </div>

      <div className="p-5 space-y-4">
        {fieldsByType()}

        <div className="pt-2 flex gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 h-[34px] bg-[#009b63] text-white rounded text-[12px] font-semibold"
          >
            Save Changes
          </button>

          <button
            type="button"
            disabled={!isEditing}
            onClick={handleDelete}
            className="h-[34px] px-4 border border-red-500 text-red-600 rounded text-[12px] font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Trash2 size={13} />
            Delete
          </button>
        </div>
      </div>
    </aside>
  );
}