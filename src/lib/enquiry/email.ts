import { Resend } from "resend";
import { buildWhatsAppUrl, siteConfig } from "@/lib/site";

function cleanEnv(value: string | undefined): string {
  return (value ?? "").trim().replace(/^["']|["']$/g, "");
}

function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatReadableDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export interface EnquiryEmailPayload {
  referenceId: string;
  name: string;
  mobile: string;
  email: string | null;
  service: string;
  eventDate: string;
  message: string;
}

export interface EnquiryEmailResult {
  studioSent: boolean;
  customerSent: boolean;
  errorMessage: string | null;
}

export async function sendEnquiryEmails(
  payload: EnquiryEmailPayload
): Promise<EnquiryEmailResult> {
  if (typeof window !== "undefined") {
    throw new Error("Email helper must run on the server.");
  }

  const apiKey = cleanEnv(process.env.RESEND_API_KEY);
  const fromEmail = cleanEnv(process.env.RESEND_FROM_EMAIL);
  const studioEmail = cleanEnv(process.env.STUDIO_NOTIFICATION_EMAIL);

  if (!apiKey || !fromEmail || !studioEmail) {
    return {
      studioSent: false,
      customerSent: false,
      errorMessage:
        "Missing RESEND_API_KEY, RESEND_FROM_EMAIL, or STUDIO_NOTIFICATION_EMAIL.",
    };
  }

  const resend = new Resend(apiKey);
  const shortRef = payload.referenceId.slice(0, 8).toUpperCase();
  const readableDate = formatReadableDate(payload.eventDate);
  const safeName = escapeHtml(payload.name);
  const safeMobile = escapeHtml(payload.mobile);
  const safeEmail = payload.email ? escapeHtml(payload.email) : "Not provided";
  const safeService = escapeHtml(payload.service);
  const safeDate = escapeHtml(readableDate);
  const safeMessage = payload.message
    ? escapeHtml(payload.message).replace(/\n/g, "<br/>")
    : "<em>No additional message</em>";
  const errors: string[] = [];

  let studioSent = false;
  let customerSent = false;

  // 1. Studio notification email
  try {
    const studioText = [
      `New website enquiry (Ref: #${shortRef})`,
      ``,
      `Name: ${payload.name}`,
      `Mobile: ${payload.mobile}`,
      `Email: ${payload.email ?? "Not provided"}`,
      `Service: ${payload.service}`,
      `Event date: ${readableDate}`,
      `Message: ${payload.message || "No additional message"}`,
    ].join("\n");

    const studioHtml = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #d4e2ee; border-top: 4px solid #0a9bdc; border-radius: 10px; overflow: hidden; background: #ffffff;">
        <div style="background: #0B1F3A; color: #ffffff; padding: 20px 24px;">
          <h1 style="margin: 0; font-size: 20px;">New Enquiry — ${escapeHtml(siteConfig.name)}</h1>
          <p style="margin: 6px 0 0; font-size: 13px; color: #cde9f9;">Reference #${shortRef}</p>
        </div>
        <div style="padding: 24px; color: #132238; font-size: 15px; line-height: 1.55;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px 0; font-weight: 600; width: 130px; color: #0B1F3A;">Name</td><td style="padding: 8px 0;">${safeName}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: 600; color: #0B1F3A;">Mobile</td><td style="padding: 8px 0;"><a href="tel:+91${safeMobile}" style="color: #0852a0;">${safeMobile}</a></td></tr>
            <tr><td style="padding: 8px 0; font-weight: 600; color: #0B1F3A;">Email</td><td style="padding: 8px 0;">${safeEmail}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: 600; color: #0B1F3A;">Service</td><td style="padding: 8px 0;">${safeService}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: 600; color: #0B1F3A;">Event date</td><td style="padding: 8px 0;">${safeDate}</td></tr>
          </table>
          <div style="margin-top: 16px; padding: 14px 16px; background: #f6f9fc; border-left: 3px solid #0852a0; border-radius: 6px;">
            <strong style="display: block; margin-bottom: 4px; color: #0B1F3A;">Message</strong>
            <div>${safeMessage}</div>
          </div>
        </div>
      </div>
    `;

    const { error } = await resend.emails.send({
      from: fromEmail,
      to: [studioEmail],
      replyTo: payload.email ?? undefined,
      subject: `New enquiry: ${payload.service} (${readableDate}) — ${payload.name}`,
      text: studioText,
      html: studioHtml,
    });

    if (error) {
      errors.push(`studio: ${error.message}`);
    } else {
      studioSent = true;
    }
  } catch (err) {
    errors.push(
      `studio: ${err instanceof Error ? err.message : "Unknown email error"}`
    );
  }

  // 2. Optional customer confirmation email
  if (payload.email) {
    try {
      const waHref = buildWhatsAppUrl(
        `Hello, following up on my enquiry (Ref #${shortRef}) for ${payload.service} on ${readableDate}.`
      );
      const customerText = [
        `Hello ${payload.name},`,
        ``,
        `Thank you for contacting ${siteConfig.name}. We have received your enquiry (Ref #${shortRef}).`,
        ``,
        `Service: ${payload.service}`,
        `Event date: ${readableDate}`,
        `Mobile: ${payload.mobile}`,
        ``,
        `Our team will review your details and get back to you soon. You can also reach us on ${siteConfig.phoneDisplay} or WhatsApp: ${waHref}`,
        ``,
        `${siteConfig.name}`,
        siteConfig.address.full,
      ].join("\n");

      const customerHtml = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #d4e2ee; border-top: 4px solid #0a9bdc; border-radius: 10px; overflow: hidden; background: #ffffff;">
          <div style="background: #0B1F3A; color: #ffffff; padding: 20px 24px;">
            <h1 style="margin: 0; font-size: 20px;">We received your enquiry</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #cde9f9;">${escapeHtml(siteConfig.name)} · Ref #${shortRef}</p>
          </div>
          <div style="padding: 24px; color: #132238; font-size: 15px; line-height: 1.6;">
            <p style="margin-top: 0;">Hello ${safeName},</p>
            <p>Thank you for getting in touch with <strong>${escapeHtml(siteConfig.name)}</strong>. We have saved your enquiry and will get back to you shortly.</p>
            <div style="margin: 18px 0; padding: 14px 16px; background: #f6f9fc; border-radius: 8px; border: 1px solid #d4e2ee;">
              <div><strong>Service:</strong> ${safeService}</div>
              <div style="margin-top: 6px;"><strong>Event date:</strong> ${safeDate}</div>
              <div style="margin-top: 6px;"><strong>Reference:</strong> #${shortRef}</div>
            </div>
            <p>Need to add details right away? Call us at <a href="${siteConfig.phoneHref}" style="color: #0852a0; font-weight: 600;">${escapeHtml(siteConfig.phoneDisplay)}</a> or <a href="${escapeHtml(waHref)}" style="color: #128c4a; font-weight: 600;">message us on WhatsApp</a>.</p>
            <p style="margin-bottom: 0; font-size: 13px; color: #4a5c72;">${escapeHtml(siteConfig.address.full)}</p>
          </div>
        </div>
      `;

      const { error } = await resend.emails.send({
        from: fromEmail,
        to: [payload.email],
        replyTo: studioEmail,
        subject: `Enquiry received (#${shortRef}) — ${siteConfig.name}`,
        text: customerText,
        html: customerHtml,
      });

      if (error) {
        errors.push(`customer: ${error.message}`);
      } else {
        customerSent = true;
      }
    } catch (err) {
      errors.push(
        `customer: ${err instanceof Error ? err.message : "Unknown email error"}`
      );
    }
  }

  return {
    studioSent,
    customerSent,
    errorMessage: errors.length > 0 ? errors.join(" | ") : null,
  };
}
