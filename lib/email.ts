import { Resend } from "resend";

const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
const FROM_EMAIL = process.env.SMTP_FROM || "Tilnest <noreply@tilnest.com>";

const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

function logFallback(subject: string, to: string, html: string) {
  console.log("=".repeat(60));
  console.log(`EMAIL (Resend not configured — logged instead)`);
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log("-".repeat(60));
  console.log(html.replace(/<[^>]*>/g, ""));
  console.log("=".repeat(60));
}

async function trySend(subject: string, to: string, html: string) {
  if (!resend) {
    logFallback(subject, to, html);
    return true;
  }
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject,
      html,
    });
    return true;
  } catch (error) {
    console.error("Failed to send email via Resend:", error);
    logFallback(subject, to, html);
    return false;
  }
}

export async function sendResetEmail(to: string, resetLink: string) {
  return trySend(
    "Reset Your Password",
    to,
    `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0F2F4A;">Password Reset</h2>
        <p>Click the link below to reset your password. This link expires in 15 minutes.</p>
        <a href="${resetLink}" style="display: inline-block; padding: 12px 24px; background-color: #007A5A; color: white; text-decoration: none; border-radius: 6px; margin: 16px 0;">Reset Password</a>
        <p style="font-size: 12px; color: #6b7280;">If you did not request this, please ignore this email.</p>
      </div>
    `
  );
}

export async function sendDelegationEmail({
  to,
  moduleName,
  role,
  tasks,
  deepLink,
}: {
  to: string;
  moduleName: string;
  role: string;
  tasks: string[];
  deepLink: string;
}) {
  return trySend(
    `New Task Assigned — ${moduleName}`,
    to,
    `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0F2F4A;">New Task Assignment</h2>
        <p>You have been assigned to <strong>${moduleName}</strong> as a <strong>${role}</strong>.</p>
        ${tasks.length ? `<p><strong>Tasks:</strong></p><ul style="color: #374151;">${tasks.map((t) => `<li>${t}</li>`).join("")}</ul>` : ""}
        <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}${deepLink}" style="display: inline-block; padding: 12px 24px; background-color: #007A5A; color: white; text-decoration: none; border-radius: 6px; margin: 16px 0;">Open Task</a>
        <p style="font-size: 12px; color: #6b7280;">This is an automated notification from the Tilnest platform.</p>
      </div>
    `
  );
}

export async function sendSurveyEmail({
  to,
  stakeholderGroupName,
  surveyUrl,
  companyName,
}: {
  to: string;
  stakeholderGroupName: string;
  surveyUrl: string;
  companyName?: string;
}) {
  const org = companyName || "Tilnest";
  return trySend(
    `${org} — Materiality Assessment Survey Invitation`,
    to,
    `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
        <div style="background-color: #0F2F4A; padding: 32px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 22px;">Materiality Assessment Survey</h1>
        </div>
        <div style="padding: 32px;">
          <p style="color: #374151; font-size: 16px; margin: 0 0 16px 0;">Dear <strong>${stakeholderGroupName}</strong>,</p>
          <p style="color: #374151; font-size: 15px; line-height: 1.6; margin: 0 0 16px 0;">
            <strong>${org}</strong> is conducting a materiality assessment to identify the sustainability topics that matter most to our business and stakeholders. As a valued stakeholder, we would like to invite you to share your perspective.
          </p>
          <p style="color: #374151; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
            Please click the button below to access the survey. It should only take a few minutes to complete.
          </p>
          <div style="text-align: center; margin: 0 0 24px 0;">
            <a href="${surveyUrl}" style="display: inline-block; padding: 14px 32px; background-color: #0B8F72; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: 600;">Start Survey</a>
          </div>
          <div style="background-color: #f9fafb; border-left: 4px solid #0B8F72; padding: 16px; margin: 0 0 24px 0;">
            <p style="color: #6b7280; font-size: 13px; margin: 0;">
              <strong>Note:</strong> This survey link is single-use and can only be submitted once. Please do not forward this email.
            </p>
          </div>
          <p style="color: #6b7280; font-size: 13px; line-height: 1.6; margin: 0 0 8px 0;">
            If you have any questions about this assessment, please contact the sustainability team at your organisation.
          </p>
        </div>
        <div style="border-top: 1px solid #e5e7eb; padding: 24px 32px; text-align: center;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0 0 4px 0;">This is an automated notification from the Tilnest platform.</p>
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">&copy; ${new Date().getFullYear()} ${org}. All rights reserved.</p>
        </div>
      </div>
    `
  );
}

export async function sendRejectionEmail({
  to,
  organizationName,
  rejectionReason,
  consultantName,
}: {
  to: string;
  organizationName: string;
  rejectionReason: string;
  consultantName: string;
}) {
  return trySend(
    `Tenant Request Rejected — ${organizationName}`,
    to,
    `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0F2F4A;">Tenant Request Update</h2>
        <p>Dear ${consultantName},</p>
        <p>Your tenant request for <strong>${organizationName}</strong> has been reviewed and <strong style="color: #dc2626;">rejected</strong> by the Master Admin.</p>
        <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 12px; margin: 16px 0;">
          <p style="margin: 0; font-weight: 600; color: #991b1b;">Reason for rejection:</p>
          <p style="margin: 4px 0 0 0; color: #7f1d1d;">${rejectionReason}</p>
        </div>
        <p>You can edit and resubmit the request from your Consultant Dashboard. Please address the reason above before resubmitting.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="font-size: 12px; color: #6b7280;">This is an automated notification from the Tilnest platform.</p>
      </div>
    `
  );
}
