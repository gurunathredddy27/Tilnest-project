export type Tenant = {
  id: string;
  organization: string;
  email?: string;
  licenses: {
    current: number;
    allowed: number;
  };
  consultant: string;
  status: "Active" | "Onboarding" | "Suspended";
  frameworks: string[];
  integrations: string[];
  aiAgent: "Running" | "Idle" | "Error";
  progress: {
    onboarding: number;
    ghg: number;
    reporting: number;
  };
  tenantId?: string;
  
};