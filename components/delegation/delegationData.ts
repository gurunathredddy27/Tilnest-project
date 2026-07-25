export type ModuleItem = {
  id: string;
  title: string;
  subtitle: string;
  progress: number;
  color: string;
  assignedUsers: string[];
};

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  access: string[];
  activeTasks: number;
  progress: number;
};

export const modules: ModuleItem[] = [
  {
    id: "materiality",
    title: "Materiality Assessment",
    subtitle: "IROs, stakeholder mapping",
    progress: 72,
    color: "#00b36b",
    assignedUsers: ["AR", "SM", "DN"],
  },
  {
    id: "ghg",
    title: "GHG Inventory",
    subtitle: "Scope 1, 2, 3 data",
    progress: 58,
    color: "#3b82f6",
    assignedUsers: ["JM", "AR", "KP"],
  },
  {
    id: "transition",
    title: "Transition Risk Analysis",
    subtitle: "Climate transition planning",
    progress: 45,
    color: "#8b5cf6",
    assignedUsers: ["TS", "DN"],
  },
  {
    id: "scenario",
    title: "Scenario Analysis",
    subtitle: "Physical climate risk",
    progress: 33,
    color: "#f97316",
    assignedUsers: ["RK", "JM"],
  },
];

export const teamMembers: TeamMember[] = [
  {
    id: "1",
    name: "Jessica Miller",
    email: "jessica@acme.com",
    avatar: "JM",
    access: ["Materiality", "GHG Inventory"],
    activeTasks: 12,
    progress: 72,
  },
  {
    id: "2",
    name: "David Kim",
    email: "david@acme.com",
    avatar: "DK",
    access: ["GHG Inventory", "Scenario Analysis"],
    activeTasks: 9,
    progress: 58,
  },
  {
    id: "3",
    name: "Sarah Thompson",
    email: "sarah@acme.com",
    avatar: "ST",
    access: ["Transition Risk"],
    activeTasks: 7,
    progress: 45,
  },
  {
    id: "4",
    name: "Raj Patel",
    email: "raj@acme.com",
    avatar: "RP",
    access: ["Scenario Analysis", "GHG Inventory"],
    activeTasks: 5,
    progress: 33,
  },
];

export const taskTree = [
  {
    title: "GHG Inventory",
    children: [
      "Scope 1 Fuel Data",
      "Scope 2 Electricity Bills",
      "Scope 3 Supplier Data",
      "Level 4 Data Entry",
      "Verification Review",
    ],
  },
  {
    title: "Materiality Assessment",
    children: [
      "Stakeholder Mapping",
      "IRO Identification",
      "Impact Scoring",
      "Final Review",
    ],
  },
];