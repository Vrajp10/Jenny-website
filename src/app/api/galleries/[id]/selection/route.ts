import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/supabase/auth";
import { canProfileAccessGallery } from "@/lib/supabase/client-gallery";
import { toggleSelectionSchema } from "@/lib/validation/client-gallery";

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const profile = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json(
      { ok: false, error: "Please log in to select photos." },
      { status: 401 }
    );
  }

  const { id: galleryId } = await context.params;
  if (!uuidSchema.safeParse(galleryId).success) {
    return NextResponse.json({ ok: false, error: "Invalid gallery ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = toggleSelectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid selection." },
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
    return NextResponse.json(
      { ok: false, error: "Gallery not found." },
      { status: 404 }
    );
  }

  if (gallery.status !== "shared" && profile.role !== "admin") {
    return NextResponse.json(
      {
        ok: false,
        error: "Selection is locked because this gallery has already been submitted.",
      },
      { status: 409 }
    );
  }

  // Confirm photo actually belongs to THIS gallery
  const { data: photo } = await supabase
    .from("client_gallery_photos")
    .select("id")
    .eq("id", parsed.data.photo_id)
    .eq("gallery_id", galleryId)
    .maybeSingle();

  if (!photo) {
    return NextResponse.json(
      { ok: false, error: "Photo not found in this gallery." },
      { status: 404 }
    );
  }

  if (parsed.data.selected) {
    // Check max_selections cap if configured
    if (gallery.max_selections !== null) {
      const { count } = await supabase
        .from("client_gallery_selections")
        .select("id", { count: "exact", head: true })
        .eq("gallery_id", galleryId);

      const { data: already } = await supabase
        .from("client_gallery_selections")
        .select("id")
        .eq("gallery_id", galleryId)
        .eq("photo_id", parsed.data.photo_id)
        .maybeSingle();

      if (!already && (count ?? 0) >= gallery.max_selections) {
        return NextResponse.json(
          {
            ok: false,
            error: `You can select up to ${gallery.max_selections} photos for this album.`,
          },
          { status: 409 }
        );
      }
    }

    const { error } = await supabase
      .from("client_gallery_selections")
      .upsert(
        {
          gallery_id: galleryId,
          photo_id: parsed.data.photo_id,
          user_id: profile.id,
        },
        { onConflict: "gallery_id,photo_id" }
      );

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }
  } else {
    const { error } = await supabase
      .from("client_gallery_selections")
      .delete()
      .eq("gallery_id", galleryId)
      .eq("photo_id", parsed.data.photo_id);

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }
  }

  // Bind customer_user_id on first customer interaction for strong identity link
  if (profile.role !== "admin" && !gallery.customer_user_id) {
    await supabase
      .from("client_galleries")
      .update({ customer_user_id: profile.id })
      .eq("id", galleryId);
  }

  return NextResponse.json({ ok: true, selected: parsed.data.selected });
}
