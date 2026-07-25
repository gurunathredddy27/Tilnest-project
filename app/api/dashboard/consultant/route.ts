import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

type TreeNode = {
  id: string;
  name: string;
  type: "Parent" | "Subsidiary" | "Facility" | "Asset";
  location?: string;
  sector?: string;
  control?: string;
  children?: TreeNode[];
};

function collectNodes(nodes: TreeNode[] = []): TreeNode[] {
  return nodes.flatMap((node) => [
    node,
    ...collectNodes(node.children || []),
  ]);
}

export async function GET(req: Request) {
  try {
    await client.connect();

    const db = client.db("tilnest");

    const { searchParams } = new URL(req.url);
    const userEmail = searchParams.get("userEmail");

    const boundary = await db
      .collection("organizational_boundaries")
      .findOne({ userEmail });

    const allNodes = collectNodes(boundary?.tree || []);

    const alerts = allNodes
      .filter((node) => {
        if (node.type === "Parent") {
          return !node.location || !node.control;
        }

        if (node.type === "Subsidiary") {
          return !node.location || !node.control;
        }

        if (node.type === "Facility") {
          return !node.location || !node.sector;
        }

        return false;
      })
      .map((node) => ({
        title: `Missing metadata for ${node.name}`,
        description: `${node.type} node is missing required boundary information.`,
        time: "Just now",
        action: "Open Org Mapping",
        severity: "high",
      }));

    return NextResponse.json({
      success: true,
      alerts,

      smartflow: [
        {
          name: "No live connector connected yet",
          category: "Smartflow setup pending",
          time: "Not synced",
          status: "Pending",
        },
      ],

      ghgSummary: {
        total: "0",
        scope1: "0",
        scope2: "0",
        scope3: "0",
        progress: "0%",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to load consultant dashboard",
        error,
      },
      { status: 500 }
    );
  }
}