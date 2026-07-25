"use client";

import { useEffect, useState } from "react";
import { useCompany } from "@/context/CompanyContext";
import { TreeNode, ControlType } from "@/components/boundary/boundaryTypes";

export function useOrgBoundary() {
  const { company } = useCompany();
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null);
  const [consolidation, setConsolidation] =
    useState<ControlType>("Operational Control");

  // LOAD (single source of truth)
  useEffect(() => {
    if (!company) return;

    const load = async () => {
      const res = await fetch(`/api/org-boundary?company=${encodeURIComponent(company)}`);
      const data = await res.json();

      if (data.success && data.boundary) {
        setTree(data.boundary.tree || []);
        setConsolidation(data.boundary.consolidation || "Operational Control");
        setSelectedNode(data.boundary.tree?.[0] || null);
      }
    };

    load();
  }, [company]);

  return {
    tree,
    setTree,
    selectedNode,
    setSelectedNode,
    consolidation,
    setConsolidation,
    company,
  };
}