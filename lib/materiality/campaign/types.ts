export type CampaignStatus = "draft" | "active" | "completed";

export type RecipientStatus = "pending" | "sent" | "opened" | "responded" | "overdue";

export type CampaignRecipient = {
  stakeholderGroupId: string;
  stakeholderGroupName: string;
  category: string;
  bucketType: "impact" | "financial" | "both";
  email?: string;
  organization?: string;
  status: RecipientStatus;
  token?: string;
  sentAt?: string;
  openedAt?: string;
  respondedAt?: string;
};

export type CampaignEmailTemplate = {
  impact: string;
  financial: string;
  combined: string;
};

export type Campaign = {
  _id?: string;
  assessmentId: string;
  campaignName: string;
  deadline?: string;
  reminderEnabled: boolean;
  recipients: CampaignRecipient[];
  status: CampaignStatus;
  emailTemplate: CampaignEmailTemplate;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type CampaignTracking = {
  campaign: Campaign;
  totalSent: number;
  totalResponded: number;
  completionRate: number;
  avgResponseTimeHours: number | null;
  impactTrack: { sent: number; responded: number; rate: number };
  financialTrack: { sent: number; responded: number; rate: number };
  readinessThresholdMet: boolean;
};
