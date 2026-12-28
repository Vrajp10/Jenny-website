import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/supabase/auth";
import { galleryPhotoUpdateSchema } from "@/lib/validation/admin";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ ok: false, error: "Invalid photo ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = galleryPhotoUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid update values." }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from("gallery_photos")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const { data: pub } = supabase.storage
    .from("public-gallery")
    .getPublicUrl(data.storage_path);

  return NextResponse.json({ ok: true, photo: { ...data, public_url: pub.publicUrl } });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ ok: false, error: "Invalid photo ID." }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  const { data: row, error: fetchError } = await supabase
    .from("gallery_photos")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !row) {
    return NextResponse.json({ ok: false, error: "Photo not found." }, { status: 404 });
  }

  const { error: deleteError } = await supabase
    .from("gallery_photos")
    .delete()
    .eq("id", id);

  if (deleteError) {
    return NextResponse.json({ ok: false, error: deleteError.message }, { status: 500 });
  }

  await supabase.storage.from("public-gallery").remove([row.storage_path]);
  return NextResponse.json({ ok: true });
}
