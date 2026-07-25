import type { Campaign, CampaignTracking, CampaignRecipient } from "../types";
import { CAMPAIGN_READINESS_THRESHOLD } from "../constants";

function calcResponseTimeHours(sentAt?: string, respondedAt?: string): number | null {
  if (!sentAt || !respondedAt) return null;
  const diff = new Date(respondedAt).getTime() - new Date(sentAt).getTime();
  return diff / (1000 * 60 * 60);
}

function trackStats(recipients: CampaignRecipient[], filter: (r: CampaignRecipient) => boolean) {
  const filtered = recipients.filter(filter);
  const sent = filtered.filter((r) => r.status !== "pending").length;
  const responded = filtered.filter((r) => r.status === "responded").length;
  const rate = sent > 0 ? Math.round((responded / sent) * 100) : 0;
  return { sent, responded, rate };
}

export function computeTracking(campaign: Campaign): CampaignTracking {
  const { recipients } = campaign;
  const totalSent = recipients.filter((r) => r.status !== "pending").length;
  const totalResponded = recipients.filter((r) => r.status === "responded").length;
  const completionRate = totalSent > 0 ? Math.round((totalResponded / totalSent) * 100) : 0;

  const responseTimes = recipients
    .map((r) => calcResponseTimeHours(r.sentAt, r.respondedAt))
    .filter((t): t is number => t !== null);
  const avgResponseTimeHours =
    responseTimes.length > 0
      ? Math.round(responseTimes.reduce((s, t) => s + t, 0) / responseTimes.length)
      : null;

  const impactTrack = trackStats(recipients, (r) => r.bucketType === "impact" || r.bucketType === "both");
  const financialTrack = trackStats(recipients, (r) => r.bucketType === "financial" || r.bucketType === "both");

  const readinessThresholdMet = completionRate >= CAMPAIGN_READINESS_THRESHOLD;

  return {
    campaign,
    totalSent,
    totalResponded,
    completionRate,
    avgResponseTimeHours,
    impactTrack,
    financialTrack,
    readinessThresholdMet,
  };
}

export function inferRecipientStatus(
  recipient: CampaignRecipient,
  responseExists: boolean
): CampaignRecipient["status"] {
  if (responseExists) return "responded";
  if (!recipient.token) return "pending";
  if (!recipient.sentAt) return "pending";
  if (recipient.openedAt) return "opened";
  return "sent";
}
