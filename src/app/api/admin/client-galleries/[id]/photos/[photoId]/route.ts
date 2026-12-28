import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/supabase/auth";
import { PRIVATE_BUCKET_ID } from "@/lib/supabase/client-gallery";

const uuidSchema = z.string().uuid();

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; photoId: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id: galleryId, photoId } = await context.params;
  if (
    !uuidSchema.safeParse(galleryId).success ||
    !uuidSchema.safeParse(photoId).success
  ) {
    return NextResponse.json({ ok: false, error: "Invalid ID." }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  const { data: photo } = await supabase
    .from("client_gallery_photos")
    .select("storage_path")
    .eq("id", photoId)
    .eq("gallery_id", galleryId)
    .maybeSingle();

  if (!photo) {
    return NextResponse.json({ ok: false, error: "Photo not found." }, { status: 404 });
  }

  const { error } = await supabase
    .from("client_gallery_photos")
    .delete()
    .eq("id", photoId)
    .eq("gallery_id", galleryId);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  await supabase.storage.from(PRIVATE_BUCKET_ID).remove([photo.storage_path]);
  return NextResponse.json({ ok: true });
}
