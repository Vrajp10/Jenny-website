import { NextResponse } from "next/server";
import { sendEnquiryEmails } from "@/lib/enquiry/email";
import { checkEnquiryRateLimit } from "@/lib/enquiry/rate-limit";
import { enquirySchema } from "@/lib/enquiry/validation";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const MIN_SUBMIT_ELAPSED_MS = 2000;

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body. Please try again." },
      { status: 400 }
    );
  }

  // 1. Validate on the server with Zod
  const parsed = enquirySchema.safeParse(rawBody);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return NextResponse.json(
      {
        ok: false,
        error: "Please check the highlighted fields and try again.",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // 2. Honeypot spam trap — pretend success so bots move on without storing or emailing
  if (data.website && data.website.trim().length > 0) {
    return NextResponse.json(
      {
        ok: true,
        referenceId: "received",
        studioEmailSent: false,
        customerEmailSent: false,
        emailWarning: false,
      },
      { status: 200 }
    );
  }

  // 3. Minimum fill-time check for automated bots
  if (
    typeof data.formStartedAt === "number" &&
    Date.now() - data.formStartedAt < MIN_SUBMIT_ELAPSED_MS
  ) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please wait a moment before submitting your enquiry.",
      },
      { status: 400 }
    );
  }

  // 4. Rate limit by hashed IP
  const rateLimit = await checkEnquiryRateLimit(request);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Too many enquiries sent from this connection. Please wait 15 minutes or reach us on WhatsApp.",
      },
      { status: 429 }
    );
  }

  // 5. Save to Supabase FIRST (enquiry must stay saved even if email fails)
  const supabase = getSupabaseAdminClient();
  const { data: inserted, error: insertError } = await supabase
    .from("enquiries")
    .insert({
      name: data.name,
      mobile: data.mobile,
      email: data.email,
      service: data.service,
      event_date: data.eventDate,
      message: data.message,
      source: "website",
      status: "new",
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    console.error("[api/enquiry] Supabase insert failed:", insertError?.message);
    return NextResponse.json(
      {
        ok: false,
        error:
          "We could not save your enquiry right now. Please try again or send it on WhatsApp.",
      },
      { status: 500 }
    );
  }

  // 6. Send Resend notification + optional customer confirmation email
  const emailResult = await sendEnquiryEmails({
    referenceId: inserted.id,
    name: data.name,
    mobile: data.mobile,
    email: data.email,
    service: data.service,
    eventDate: data.eventDate,
    message: data.message,
  });

  // Record email delivery status on the saved enquiry row
  const { error: updateError } = await supabase
    .from("enquiries")
    .update({
      email_studio_sent: emailResult.studioSent,
      email_customer_sent: emailResult.customerSent,
      email_error: emailResult.errorMessage,
    })
    .eq("id", inserted.id);

  if (updateError) {
    console.error("[api/enquiry] Failed to update email status:", updateError.message);
  }

  const emailWarning =
    !emailResult.studioSent || (Boolean(data.email) && !emailResult.customerSent);

  return NextResponse.json(
    {
      ok: true,
      referenceId: inserted.id,
      studioEmailSent: emailResult.studioSent,
      customerEmailSent: emailResult.customerSent,
      emailWarning,
    },
    { status: 201 }
  );
}
