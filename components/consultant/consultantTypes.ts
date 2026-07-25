export type ConsultantTenantStatus =
  | "DRAFT"
  | "ACTIVE"
  | "SUSPENDED"
  | "PENDING_APPROVAL"
  | "REJECTED";

export type ConsultantTenant = {
  id: string;
  organization: string;
  licenses: number;
  frameworks: string[];
  status: ConsultantTenantStatus;
  onboardingProgress: number;
  emissionsTracked: number;
  rejectionReason?: string;
};