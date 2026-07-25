export const CAMPAIGN_READINESS_THRESHOLD = 50;

export const DEFAULT_EMAIL_TEMPLATES = {
  impact: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
  <div style="background-color: #0F2F4A; padding: 20px; text-align: center;">
    <h1 style="color: #ffffff; margin: 0; font-size: 14px;">Materiality Assessment — Impact Survey</h1>
  </div>
  <div style="padding: 20px;">
    <p style="color: #374151; font-size: 12px; margin: 0 0 10px 0;">Dear <strong>{{name}}</strong>,</p>
    <p style="color: #374151; font-size: 11px; line-height: 1.6; margin: 0 0 10px 0;">
      <strong>{{company}}</strong> is conducting a materiality assessment to understand the sustainability topics that matter most. As a valued stakeholder, we invite you to share your perspective on <strong>impact materiality</strong> — how our activities affect the environment, society, and economy.
    </p>
    <p style="color: #374151; font-size: 11px; line-height: 1.6; margin: 0 0 16px 0;">
      Please click the button below to access the survey. It should only take a few minutes.
    </p>
    <div style="text-align: center; margin: 0 0 16px 0;">
      <a href="{{surveyUrl}}" style="display: inline-block; padding: 8px 20px; background-color: #0B8F72; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 11px; font-weight: 600;">Start Impact Survey</a>
    </div>
    <div style="background-color: #f9fafb; border-left: 3px solid #0B8F72; padding: 10px; margin: 0 0 16px 0;">
      <p style="color: #6b7280; font-size: 10px; margin: 0;">
        <strong>Note:</strong> This survey link is single-use and can only be submitted once. Please do not forward this email.
      </p>
    </div>
  </div>
  <div style="border-top: 1px solid #e5e7eb; padding: 14px 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 9px; margin: 0 0 3px 0;">This is an automated notification from the Tilnest platform.</p>
    <p style="color: #9ca3af; font-size: 9px; margin: 0;">&copy; {{year}} {{company}}. All rights reserved.</p>
  </div>
</div>`,

  financial: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
  <div style="background-color: #0F2F4A; padding: 20px; text-align: center;">
    <h1 style="color: #ffffff; margin: 0; font-size: 14px;">Materiality Assessment — Financial Survey</h1>
  </div>
  <div style="padding: 20px;">
    <p style="color: #374151; font-size: 12px; margin: 0 0 10px 0;">Dear <strong>{{name}}</strong>,</p>
    <p style="color: #374151; font-size: 11px; line-height: 1.6; margin: 0 0 10px 0;">
      <strong>{{company}}</strong> is conducting a materiality assessment to understand the sustainability topics that matter most to our business and stakeholders. As a valued stakeholder, we invite you to share your perspective on <strong>financial materiality</strong> — how sustainability issues affect our enterprise value and financial performance.
    </p>
    <p style="color: #374151; font-size: 11px; line-height: 1.6; margin: 0 0 16px 0;">
      Please click the button below to access the survey. It should only take a few minutes.
    </p>
    <div style="text-align: center; margin: 0 0 16px 0;">
      <a href="{{surveyUrl}}" style="display: inline-block; padding: 8px 20px; background-color: #0B8F72; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 11px; font-weight: 600;">Start Financial Survey</a>
    </div>
    <div style="background-color: #f9fafb; border-left: 3px solid #0B8F72; padding: 10px; margin: 0 0 16px 0;">
      <p style="color: #6b7280; font-size: 10px; margin: 0;">
        <strong>Note:</strong> This survey link is single-use and can only be submitted once. Please do not forward this email.
      </p>
    </div>
  </div>
  <div style="border-top: 1px solid #e5e7eb; padding: 14px 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 9px; margin: 0 0 3px 0;">This is an automated notification from the Tilnest platform.</p>
    <p style="color: #9ca3af; font-size: 9px; margin: 0;">&copy; {{year}} {{company}}. All rights reserved.</p>
  </div>
</div>`,

  combined: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
  <div style="background-color: #0F2F4A; padding: 20px; text-align: center;">
    <h1 style="color: #ffffff; margin: 0; font-size: 14px;">Materiality Assessment Survey</h1>
  </div>
  <div style="padding: 20px;">
    <p style="color: #374151; font-size: 12px; margin: 0 0 10px 0;">Dear <strong>{{name}}</strong>,</p>
    <p style="color: #374151; font-size: 11px; line-height: 1.6; margin: 0 0 10px 0;">
      <strong>{{company}}</strong> is conducting a materiality assessment to identify the sustainability topics that matter most to our business and stakeholders. As a valued stakeholder, we would like to invite you to share your perspective on both <strong>impact</strong> and <strong>financial materiality</strong>.
    </p>
    <p style="color: #374151; font-size: 11px; line-height: 1.6; margin: 0 0 16px 0;">
      Please click the button below to access the survey. It should only take a few minutes to complete.
    </p>
    <div style="text-align: center; margin: 0 0 16px 0;">
      <a href="{{surveyUrl}}" style="display: inline-block; padding: 8px 20px; background-color: #0B8F72; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 11px; font-weight: 600;">Start Survey</a>
    </div>
    <div style="background-color: #f9fafb; border-left: 3px solid #0B8F72; padding: 10px; margin: 0 0 16px 0;">
      <p style="color: #6b7280; font-size: 10px; margin: 0;">
        <strong>Note:</strong> This survey link is single-use and can only be submitted once. Please do not forward this email.
      </p>
    </div>
  </div>
  <div style="border-top: 1px solid #e5e7eb; padding: 14px 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 9px; margin: 0 0 3px 0;">This is an automated notification from the Tilnest platform.</p>
    <p style="color: #9ca3af; font-size: 9px; margin: 0;">&copy; {{year}} {{company}}. All rights reserved.</p>
  </div>
</div>`,
};

export const REMINDER_EMAIL_SUBJECT = "{{company}} — Reminder: Please Complete Your Materiality Survey";

export const REMINDER_EMAIL_BODY = `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
  <div style="background-color: #0F2F4A; padding: 20px; text-align: center;">
    <h1 style="color: #ffffff; margin: 0; font-size: 14px;">Survey Reminder</h1>
  </div>
  <div style="padding: 20px;">
    <p style="color: #374151; font-size: 12px; margin: 0 0 10px 0;">Dear <strong>{{name}}</strong>,</p>
    <p style="color: #374151; font-size: 11px; line-height: 1.6; margin: 0 0 16px 0;">
      This is a friendly reminder that <strong>{{company}}</strong> is waiting for your response on the materiality assessment survey. Your input is valuable to us.
    </p>
    <div style="text-align: center; margin: 0 0 16px 0;">
      <a href="{{surveyUrl}}" style="display: inline-block; padding: 8px 20px; background-color: #0B8F72; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 11px; font-weight: 600;">Complete Survey</a>
    </div>
  </div>
  <div style="border-top: 1px solid #e5e7eb; padding: 14px 20px; text-align: center;">
    <p style="color: #9ca3af; font-size: 9px; margin: 0;">This is an automated reminder from the Tilnest platform.</p>
  </div>
</div>`;
