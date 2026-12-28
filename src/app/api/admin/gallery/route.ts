import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/supabase/auth";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  GALLERY_DB_CATEGORIES,
  MAX_IMAGE_SIZE_BYTES,
} from "@/lib/validation/admin";

function extFromMime(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/avif") return "avif";
  return "jpg";
}

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from("gallery_photos")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const photos = (data ?? []).map((row) => {
    const { data: pub } = supabase.storage
      .from("public-gallery")
      .getPublicUrl(row.storage_path);
    return { ...row, public_url: pub.publicUrl };
  });

  return NextResponse.json({ ok: true, photos });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("file");
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const altText = String(formData.get("alt_text") ?? "").trim();
  const widthRaw = Number(formData.get("width") ?? 0);
  const heightRaw = Number(formData.get("height") ?? 0);
  const isPublished = formData.get("is_published") !== "false";

  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Please choose an image file." }, { status: 400 });
  }

  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return NextResponse.json(
      { ok: false, error: "Allowed formats: JPEG, PNG, WebP, or AVIF." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Image must be smaller than 15 MB." },
      { status: 400 }
    );
  }

  if (!title || title.length > 160) {
    return NextResponse.json(
      { ok: false, error: "Enter a photo title (1–160 characters)." },
      { status: 400 }
    );
  }

  if (
    !GALLERY_DB_CATEGORIES.includes(
      category as (typeof GALLERY_DB_CATEGORIES)[number]
    )
  ) {
    return NextResponse.json({ ok: false, error: "Choose a valid category." }, { status: 400 });
  }

  const ext = extFromMime(file.type);
  const storagePath = `${category}/${randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabase = getSupabaseAdminClient();
  const { error: uploadError } = await supabase.storage
    .from("public-gallery")
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { ok: false, error: uploadError.message },
      { status: 500 }
    );
  }

  const width = Number.isFinite(widthRaw) && widthRaw > 0 ? Math.round(widthRaw) : null;
  const height = Number.isFinite(heightRaw) && heightRaw > 0 ? Math.round(heightRaw) : null;

  const { data: row, error: dbError } = await supabase
    .from("gallery_photos")
    .insert({
      title,
      category,
      storage_path: storagePath,
      width,
      height,
      alt_text: altText || title,
      is_published: isPublished,
      uploaded_by: auth.profile.id,
    })
    .select("*")
    .single();

  if (dbError || !row) {
    await supabase.storage.from("public-gallery").remove([storagePath]);
    return NextResponse.json(
      { ok: false, error: dbError?.message ?? "Could not save photo metadata." },
      { status: 500 }
    );
  }

  const { data: pub } = supabase.storage
    .from("public-gallery")
    .getPublicUrl(row.storage_path);

  return NextResponse.json(
    { ok: true, photo: { ...row, public_url: pub.publicUrl } },
    { status: 201 }
  );
}
