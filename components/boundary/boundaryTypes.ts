export type NodeType = "Parent" | "Subsidiary" | "Facility" | "Asset";

export type ControlType =
  | "Operational Control"
  | "Financial Control"
  | "Equity Share";

export type TreeNode = {
  id: string;
  name: string;
  type: NodeType;
  location: string;
  ownership?: string;
  sector: string;
  control?: ControlType;
  parentId?: string;
  children?: TreeNode[];
  expanded?: boolean;
};


export const initialTree: TreeNode[] = [];