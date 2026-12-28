import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/supabase/auth";
import {
  createSignedPhotoUrlMap,
  PRIVATE_BUCKET_ID,
} from "@/lib/supabase/client-gallery";
import { clientGalleryUpdateSchema } from "@/lib/validation/client-gallery";

const uuidSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ ok: false, error: "Invalid gallery ID." }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  const [{ data: gallery, error }, { data: photos }, { data: selections }] =
    await Promise.all([
      supabase.from("client_galleries").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("client_gallery_photos")
        .select("*")
        .eq("gallery_id", id)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("client_gallery_selections")
        .select("photo_id")
        .eq("gallery_id", id),
    ]);

  if (error || !gallery) {
    return NextResponse.json({ ok: false, error: "Gallery not found." }, { status: 404 });
  }

  const pathList = (photos ?? []).map((p) => p.storage_path);
  const signedMap = await createSignedPhotoUrlMap(pathList);
  const selectedIds = new Set((selections ?? []).map((s) => s.photo_id));

  const enrichedPhotos = (photos ?? []).map((p) => ({
    ...p,
    signed_url: signedMap.get(p.storage_path) ?? null,
    selected: selectedIds.has(p.id),
  }));

  return NextResponse.json({
    ok: true,
    gallery,
    photos: enrichedPhotos,
    selectedPhotoIds: Array.from(selectedIds),
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ ok: false, error: "Invalid gallery ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = clientGalleryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid update." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdminClient();
  const updatePayload: {
    title?: string;
    description?: string;
    customer_email?: string;
    customer_user_id?: string | null;
    event_date?: string | null;
    max_selections?: number | null;
    status?: string;
  } = { ...parsed.data };

  if (parsed.data.customer_email) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", parsed.data.customer_email)
      .maybeSingle();
    updatePayload.customer_user_id = profile?.id ?? null;
  }

  const { data, error } = await supabase
    .from("client_galleries")
    .update(updatePayload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, gallery: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ ok: false, error: "Invalid gallery ID." }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  const { data: photos } = await supabase
    .from("client_gallery_photos")
    .select("storage_path")
    .eq("gallery_id", id);

  const { error } = await supabase.from("client_galleries").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const paths = (photos ?? []).map((p) => p.storage_path);
  if (paths.length > 0) {
    await supabase.storage.from(PRIVATE_BUCKET_ID).remove(paths);
  }

  return NextResponse.json({ ok: true });
}
