import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireAdminApi } from "@/lib/supabase/auth";
import {
  createSignedPhotoUrlMap,
  PRIVATE_BUCKET_ID,
} from "@/lib/supabase/client-gallery";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from "@/lib/validation/admin";

const uuidSchema = z.string().uuid();

function extFromMime(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/avif") return "avif";
  return "jpg";
}

function safeFilename(name: string): string {
  return name.replace(/[^\w.\- ]+/g, "_").slice(0, 200) || "photo.jpg";
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id: galleryId } = await context.params;
  if (!uuidSchema.safeParse(galleryId).success) {
    return NextResponse.json({ ok: false, error: "Invalid gallery ID." }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  const { data: gallery } = await supabase
    .from("client_galleries")
    .select("id")
    .eq("id", galleryId)
    .maybeSingle();

  if (!gallery) {
    return NextResponse.json({ ok: false, error: "Gallery not found." }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("file");
  const widthRaw = Number(formData.get("width") ?? 0);
  const heightRaw = Number(formData.get("height") ?? 0);

  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Select an image file." }, { status: 400 });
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

  // Strictly scoped folder prefix: <gallery_id>/<uuid>.<ext> matches storage RLS policy
  const storagePath = `${galleryId}/${randomUUID()}.${extFromMime(file.type)}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from(PRIVATE_BUCKET_ID)
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ ok: false, error: uploadError.message }, { status: 500 });
  }

  const width = Number.isFinite(widthRaw) && widthRaw > 0 ? Math.round(widthRaw) : null;
  const height = Number.isFinite(heightRaw) && heightRaw > 0 ? Math.round(heightRaw) : null;

  const { data: photo, error: dbError } = await supabase
    .from("client_gallery_photos")
    .insert({
      gallery_id: galleryId,
      storage_path: storagePath,
      filename: safeFilename(file.name),
      width,
      height,
    })
    .select("*")
    .single();

  if (dbError || !photo) {
    await supabase.storage.from(PRIVATE_BUCKET_ID).remove([storagePath]);
    return NextResponse.json(
      { ok: false, error: dbError?.message ?? "Could not save photo." },
      { status: 500 }
    );
  }

  const signedMap = await createSignedPhotoUrlMap([storagePath]);
  return NextResponse.json(
    {
      ok: true,
      photo: {
        ...photo,
        signed_url: signedMap.get(storagePath) ?? null,
        selected: false,
      },
    },
    { status: 201 }
  );
}
