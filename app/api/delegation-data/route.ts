import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

const activeModules = [
  {
    id: "materiality",
    title: "Materiality Assessment",
    subtitle: "IROs, stakeholder mapping",
    color: "#00b36b",
  },
  {
    id: "ghg",
    title: "GHG Inventory",
    subtitle: "Scope 1, 2, 3 data",
    color: "#3b82f6",
  },
  {
    id: "transition",
    title: "Transition Risk Analysis",
    subtitle: "Climate transition planning",
    color: "#8b5cf6",
  },
  {
    id: "scenario",
    title: "Scenario Analysis",
    subtitle: "Physical climate risk",
    color: "#f97316",
  },
];

function initials(email: string) {
  return email
    .split("@")[0]
    .split(/[._-]/)
    .map((x) => x[0]?.toUpperCase())
    .join("")
    .slice(0, 2);
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const company = searchParams.get("company");
    const fy = searchParams.get("fy");

    if (!company || !fy) {
      return NextResponse.json(
        { success: false, error: "Missing company or fy" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("tilnest");

    const delegations = await db
      .collection("delegations")
      .find({ company, fy })
      .toArray();

    const modules = activeModules.map((module) => {
      const moduleDelegations = delegations.filter(
        (item) =>
          item.selectedId === module.id ||
          item.selectedName === module.title ||
          item.deepLink?.toLowerCase().includes(module.id)
      );

      const assignedUsers = Array.from(
        new Set(
          moduleDelegations
            .map((item) => item.inviteEmail)
            .filter(Boolean)
            .map(initials)
        )
      );

      const totalTasks = moduleDelegations.reduce(
        (sum, item) => sum + (item.selectedTasks?.length || 0),
        0
      );

      const progress = Math.min(totalTasks * 10, 100);

      return {
        ...module,
        progress,
        assignedUsers,
      };
    });

    const userMap = new Map<string, any>();

    delegations.forEach((item) => {
      if (!item.inviteEmail) return;

      const existing = userMap.get(item.inviteEmail) || {
        id: item.inviteEmail,
        name: item.inviteEmail.split("@")[0],
        email: item.inviteEmail,
        avatar: initials(item.inviteEmail),
        access: [],
        activeTasks: 0,
        progress: 0,
      };

      existing.access = Array.from(
        new Set([...existing.access, item.selectedName])
      );

      existing.activeTasks += item.selectedTasks?.length || 0;
      existing.progress = Math.min(existing.activeTasks * 10, 100);

      userMap.set(item.inviteEmail, existing);
    });

    return NextResponse.json({
      success: true,
      modules,
      teamMembers: Array.from(userMap.values()),
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}