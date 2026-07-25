"use client";

import {
  Building2,
  Factory,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Plus,
  Upload,
  AlertTriangle,
  Pencil,
} from "lucide-react";

import { Dispatch, SetStateAction, useState, useRef } from "react";
import { ControlType, TreeNode, NodeType } from "./boundaryTypes";

type Props = {
  tree: TreeNode[];
  setTree: Dispatch<SetStateAction<TreeNode[]>>;

  selectedNode: TreeNode | null;
  setSelectedNode: Dispatch<SetStateAction<TreeNode | null>>;

  consolidation: ControlType;
  setConsolidation: Dispatch<SetStateAction<ControlType>>;

  isEditing: boolean;
  setIsEditing: Dispatch<SetStateAction<boolean>>;
};

export default function BoundaryTreePanel({
  tree,
  setTree,
  selectedNode,
  setSelectedNode,
  consolidation,
  setConsolidation,
  isEditing,
  setIsEditing,
}: Props) {

  
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [start, setStart] = useState({ x: 0, y: 0 });
  const [importResult, setImportResult] = useState<{ count: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const hasWarning = (node: TreeNode) => {
  if (node.type === "Parent") {
    return !node.name || !node.location || !node.control;
  }

  if (node.type === "Subsidiary") {
    return !node.name || !node.location || !node.control;
  }

  if (node.type === "Facility") {
    return !node.name || !node.location || !node.sector;
  }

  return false;
};

  const toggleNode = (id: string, nodes: TreeNode[]): TreeNode[] =>
    nodes.map((node) =>
      node.id === id
        ? { ...node, expanded: !node.expanded }
        : {
            ...node,
            children: node.children ? toggleNode(id, node.children) : [],
          }
    );

  const updateNode = (
    nodes: TreeNode[],
    nodeId: string,
    newChild: TreeNode
  ): TreeNode[] => {
    return nodes.map((node) => {
      if (node.id === nodeId) {
        return {
          ...node,
          expanded: true,
          children: [...(node.children || []), newChild],
        };
      }

      return {
        ...node,
        children: node.children ? updateNode(node.children, nodeId, newChild) : [],
      };
    });
  };

  const handleAddNode = () => {
    let nodeType: NodeType = "Parent";

    if (tree.length > 0) {
      if (!selectedNode) {
        alert("Please select a parent node first.");
        return;
      }

      if (selectedNode.type === "Facility") {
        alert("Facility cannot have child nodes.");
        return;
      }

      const choice = prompt("Enter node type: Subsidiary or Facility");

      if (choice !== "Subsidiary" && choice !== "Facility") {
        alert("Please enter only Subsidiary or Facility");
        return;
      }

      nodeType = choice;
    }

    const newNode: TreeNode = {
      id: Date.now().toString(),
      name:
        nodeType === "Parent"
          ? "New Parent Company"
          : nodeType === "Subsidiary"
          ? "New Subsidiary"
          : "New Facility",
      type: nodeType,
      location: "",
      sector: "",
      control: consolidation,
      parentId: selectedNode?.id,
      expanded: true,
      children: [],
    };

    if (tree.length === 0) {
      setTree([newNode]);
    } else if (selectedNode) {
      setTree((prev) => updateNode(prev, selectedNode.id, newNode));
    }

    setSelectedNode(newNode);
  };
  const handleCsvImport = (file: File) => {
  const reader = new FileReader();

  reader.onload = () => {
    const text = reader.result as string;

    const rows = text.split("\n").filter(Boolean);
    const headers = rows[0].split(",").map(h => h.trim().toLowerCase());

    const required = ["name", "type", "parent", "location", "sector"];
    const valid = required.every(h => headers.includes(h));

    if (!valid) {
      alert("Invalid CSV format. Required columns: name, type, parent, location, sector");
      return;
    }

    const dataRows = rows.slice(1);

    const nodeMap = new Map<string, TreeNode>();

    dataRows.forEach(row => {
      const [name, type, parent, location, sector] =
        row.split(",").map(v => v.trim());

      nodeMap.set(name, {
        id: crypto.randomUUID(),
        name,
        type: type as TreeNode["type"],
        location,
        sector,
        control: consolidation,
        parentId: parent || undefined,
        expanded: true,
        children: [],
      });
    });

    const tree: TreeNode[] = [];

    nodeMap.forEach(node => {
      if (node.parentId && nodeMap.has(node.parentId)) {
        const parent = nodeMap.get(node.parentId)!;

        if (!parent.children) parent.children = [];

        parent.children.push(node);
      } else {
        tree.push(node);
      }
    });

    setTree(tree);
    setSelectedNode(tree[0] || null);
    setImportResult({ count: nodeMap.size });
    setTimeout(() => setImportResult(null), 4000);
  };

  reader.readAsText(file);
};
  const renderTree = (nodes: TreeNode[], level = 0) => {
    return nodes.map((node) => (
      <div key={node.id} className="relative">
        <div
          onClick={() => {
            if (isEditing) {
              setSelectedNode(node);
            }
          }}
          className={`group h-[34px] flex items-center justify-between pr-3 cursor-pointer border-l-4 ${
            selectedNode?.id === node.id
              ? "bg-[#e9fbf1] border-l-[#009b63]"
              : "border-l-transparent hover:bg-gray-50"
          } ${hasWarning(node) ? "border-r-4 border-r-red-400" : ""}`}
          style={{ paddingLeft: `${level * 32 + 16}px` }}
        >
          <div className="flex items-center gap-2 text-[13px] text-black">
            <GripVertical size={13} className="text-gray-400" />

            {node.children && node.children.length > 0 ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTree(toggleNode(node.id, tree));
                }}
              >
                {node.expanded ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>
            ) : (
              <ChevronRight size={14} className="text-gray-400" />
            )}

            {node.type === "Parent" || node.type === "Subsidiary" ? (
              <Building2 size={15} className="text-blue-500" />
            ) : (
              <Factory size={15} className="text-green-600" />
            )}

            <span>{node.name}</span>

            {hasWarning(node) && (
              <AlertTriangle size={13} className="text-red-500" />
            )}
          </div>

          <span className="text-[11px] text-gray-500 bg-gray-100 px-2 py-1 rounded">
            {node.type}
          </span>
        </div>
        {node.expanded && node.children && node.children.length > 0 && (
          <div className="ml-6 border-l border-gray-300">
            {renderTree(node.children, level + 1)}
          </div>
        )}
      </div>
    ));
  };

  return (
    <section className="h-full border-r overflow-y-auto">
      <div className="h-[48px] flex items-center justify-between px-4 border-b">
        <h2 className="text-[16px] font-semibold">Organizational Structure</h2>

        <div className="flex items-center gap-2">
  {importResult && (
    <span className="text-[11px] text-[#009b63] font-medium whitespace-nowrap">
      {importResult.count} nodes imported
    </span>
  )}

  <label className="h-[30px] px-3 bg-gray-100 border rounded text-[12px] font-semibold flex items-center gap-2 cursor-pointer hover:bg-gray-200">
    <Upload size={13} />
    CSV Import
    <input
      ref={fileRef}
      type="file"
      accept=".csv"
      className="hidden"
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) handleCsvImport(file);
        if (fileRef.current) fileRef.current.value = "";
      }}
    />
  </label>

<button
  type="button"
  onClick={() => setIsEditing(true)}
  disabled={isEditing}
  className="h-[30px] px-3 bg-gray-100 border rounded text-[12px] font-semibold flex items-center gap-2 cursor-pointer hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
>
  <Pencil size={13} />
  Edit Boundary
</button>

<button
  type="button"
  disabled={!isEditing}
  onClick={handleAddNode}
  className="h-[30px] bg-[#009b63] text-white px-4 rounded text-[12px] font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
>
  <Plus size={13} />
  Add Node
</button>
</div>
      </div>

      <div
  className="h-[calc(100vh-132px)] overflow-hidden cursor-grab bg-white"
  onWheel={(e) => {
    e.preventDefault();

    setZoom((prev) => {
      const next = e.deltaY < 0 ? prev + 0.08 : prev - 0.08;
      return Math.min(Math.max(next, 0.6), 1.8);
    });
  }}
  onMouseDown={(e) => {
          setDragging(true);
          setStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
        }}
        onMouseMove={(e) => {
          if (!dragging) return;

          setPan({
            x: e.clientX - start.x,
            y: e.clientY - start.y,
          });
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "top left",
          }}
        >
          {tree.length === 0 ? (
            <div className="h-full flex items-center justify-center text-gray-400 text-[13px] p-10">
              No boundary added. Click Add Node or import CSV.
            </div>
          ) : (
            renderTree(tree)
          )}
        </div>
      </div>
    </section>
  );
}