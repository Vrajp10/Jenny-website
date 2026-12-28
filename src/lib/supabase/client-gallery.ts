import { Resend } from "resend";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AuthenticatedProfile } from "@/lib/supabase/auth";
import { siteConfig } from "@/lib/site";

export const PRIVATE_BUCKET_ID = "client-galleries";
export const SIGNED_URL_TTL_SECONDS = 3600; // 1 hour expiring signed links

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

export function canProfileAccessGallery(
  profile: AuthenticatedProfile,
  gallery: {
    status: string;
    customer_user_id: string | null;
    customer_email: string;
  }
): boolean {
  if (profile.role === "admin") return true;
  if (gallery.status === "draft") return false;

  const emailMatch =
    gallery.customer_email.trim().toLowerCase() ===
    profile.email.trim().toLowerCase();
  const idMatch =
    gallery.customer_user_id !== null &&
    gallery.customer_user_id === profile.id;

  return idMatch || emailMatch;
}

export async function createSignedPhotoUrlMap(
  storagePaths: string[],
  expiresInSeconds = SIGNED_URL_TTL_SECONDS
): Promise<Map<string, string>> {
  const urlMap = new Map<string, string>();
  if (storagePaths.length === 0) return urlMap;

  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.storage
    .from(PRIVATE_BUCKET_ID)
    .createSignedUrls(storagePaths, expiresInSeconds);

  if (error || !data) {
    console.error("[client-gallery] Failed to create signed URLs:", error?.message);
    return urlMap;
  }

  for (const item of data) {
    if (item.path && item.signedUrl) {
      urlMap.set(item.path, item.signedUrl);
    }
  }

  return urlMap;
}

export async function sendGallerySelectionEmail(params: {
  galleryTitle: string;
  galleryId: string;
  customerEmail: string;
  customerName: string | null;
  selectedFilenames: string[];
  selectionNote: string;
}): Promise<{ sent: boolean; error: string | null }> {
  const apiKey = cleanEnv(process.env.RESEND_API_KEY);
  const fromEmail = cleanEnv(process.env.RESEND_FROM_EMAIL);
  const studioEmail = cleanEnv(process.env.STUDIO_NOTIFICATION_EMAIL);

  if (!apiKey || !fromEmail || !studioEmail) {
    return {
      sent: false,
      error: "Missing Resend environment variables.",
    };
  }

  try {
    const resend = new Resend(apiKey);
    const displayName = params.customerName || params.customerEmail;
    const count = params.selectedFilenames.length;
    const fileListText = params.selectedFilenames.map((f) => `- ${f}`).join("\n");
    const fileListHtml = params.selectedFilenames
      .map((f) => `<li style="margin: 4px 0;">${escapeHtml(f)}</li>`)
      .join("");

    const noteText = params.selectionNote || "No additional note.";
    const noteHtml = params.selectionNote
      ? escapeHtml(params.selectionNote).replace(/\n/g, "<br/>")
      : "<em>No additional note</em>";

    const { error } = await resend.emails.send({
      from: fromEmail,
      to: [studioEmail],
      replyTo: params.customerEmail,
      subject: `Album selection submitted: ${params.galleryTitle} (${count} photos)`,
      text: [
        `A client has submitted their album photo selection for ${siteConfig.name}.`,
        ``,
        `Gallery: ${params.galleryTitle}`,
        `Customer: ${displayName} (${params.customerEmail})`,
        `Selected photos (${count}):`,
        fileListText,
        ``,
        `Note: ${noteText}`,
      ].join("\n"),
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #d4e2ee; border-top: 4px solid #0a9bdc; border-radius: 10px; overflow: hidden; background: #ffffff;">
          <div style="background: #0B1F3A; color: #ffffff; padding: 20px 24px;">
            <h1 style="margin: 0; font-size: 20px;">Album Selection Submitted</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #cde9f9;">${escapeHtml(params.galleryTitle)} · ${count} photos</p>
          </div>
          <div style="padding: 24px; color: #132238; font-size: 15px; line-height: 1.55;">
            <p style="margin-top: 0;"><strong>Customer:</strong> ${escapeHtml(displayName)} (<a href="mailto:${escapeHtml(params.customerEmail)}" style="color: #0852a0;">${escapeHtml(params.customerEmail)}</a>)</p>
            <div style="margin: 16px 0; padding: 14px 16px; background: #f6f9fc; border-left: 3px solid #0852a0; border-radius: 6px;">
              <strong style="display: block; margin-bottom: 4px; color: #0B1F3A;">Customer Note</strong>
              <div>${noteHtml}</div>
            </div>
            <p style="margin-bottom: 6px;"><strong>Selected filenames (${count}):</strong></p>
            <ul style="padding-left: 18px; font-size: 13px; color: #4a5c72;">
              ${fileListHtml}
            </ul>
          </div>
        </div>
      `,
    });

    if (error) {
      return { sent: false, error: error.message };
    }
    return { sent: true, error: null };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Unknown email error",
    };
  }
}
