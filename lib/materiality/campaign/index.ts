export type { Campaign, CampaignRecipient, CampaignStatus, RecipientStatus, CampaignEmailTemplate, CampaignTracking } from "./types";
export { CAMPAIGN_READINESS_THRESHOLD, DEFAULT_EMAIL_TEMPLATES, REMINDER_EMAIL_SUBJECT, REMINDER_EMAIL_BODY } from "./constants";
export { computeTracking, inferRecipientStatus } from "./calculators/readiness";
