import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/supabase/auth";
import {
  canProfileAccessGallery,
  sendGallerySelectionEmail,
} from "@/lib/supabase/client-gallery";
import { submitSelectionSchema } from "@/lib/validation/client-gallery";

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json(
      { ok: false, error: "Please log in to submit your selection." },
      { status: 401 }
    );
  }

  const { id: galleryId } = await context.params;
  if (!uuidSchema.safeParse(galleryId).success) {
    return NextResponse.json({ ok: false, error: "Invalid gallery ID." }, { status: 400 });
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = submitSelectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Note must be 1000 characters or fewer." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdminClient();
  const { data: gallery } = await supabase
    .from("client_galleries")
    .select("*")
    .eq("id", galleryId)
    .maybeSingle();

  if (!gallery || !canProfileAccessGallery(profile, gallery)) {
    return NextResponse.json({ ok: false, error: "Gallery not found." }, { status: 404 });
  }

  if (gallery.status !== "shared") {
    return NextResponse.json(
      { ok: false, error: "This selection has already been submitted." },
      { status: 409 }
    );
  }

  // Fetch selected photos for this gallery
  const { data: selectedRows } = await supabase
    .from("client_gallery_selections")
    .select("photo_id")
    .eq("gallery_id", galleryId);

  const photoIds = (selectedRows ?? []).map((r) => r.photo_id);
  if (photoIds.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Select at least one photo before submitting." },
      { status: 400 }
    );
  }

  const { data: photos } = await supabase
    .from("client_gallery_photos")
    .select("filename")
    .eq("gallery_id", galleryId)
    .in("id", photoIds)
    .order("filename", { ascending: true });

  const selectedFilenames = (photos ?? []).map((p) => p.filename);

  // Lock selection in Supabase FIRST (saved even if email fails)
  const { error: updateError } = await supabase
    .from("client_galleries")
    .update({
      status: "selection_submitted",
      selection_submitted_at: new Date().toISOString(),
      selection_note: parsed.data.selection_note,
      customer_user_id: gallery.customer_user_id ?? profile.id,
    })
    .eq("id", galleryId);

  if (updateError) {
    return NextResponse.json(
      { ok: false, error: "Could not save your submission. Please try again." },
      { status: 500 }
    );
  }

  // Notify studio via Resend
  const emailResult = await sendGallerySelectionEmail({
    galleryTitle: gallery.title,
    galleryId: gallery.id,
    customerEmail: gallery.customer_email,
    customerName: profile.fullName,
    selectedFilenames,
    selectionNote: parsed.data.selection_note,
  });

  return NextResponse.json({
    ok: true,
    count: selectedFilenames.length,
    emailSent: emailResult.sent,
    emailWarning: !emailResult.sent,
  });
}
