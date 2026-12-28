import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ClientGalleryViewer } from "@/components/ClientGalleryViewer";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireUserPage } from "@/lib/supabase/auth";
import {
  canProfileAccessGallery,
  createSignedPhotoUrlMap,
} from "@/lib/supabase/client-gallery";

export const metadata: Metadata = {
  title: "Private Client Gallery",
  robots: { index: false, follow: false },
};

const uuidSchema = z.string().uuid();

export default async function PrivateGalleryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireUserPage(`/galleries/${id}`);

  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const supabase = getSupabaseAdminClient();
  const { data: gallery } = await supabase
    .from("client_galleries")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  // Never leak whether another customer's gallery exists
  if (!gallery || !canProfileAccessGallery(profile, gallery)) {
    notFound();
  }

  const [{ data: photos }, { data: selections }] = await Promise.all([
    supabase
      .from("client_gallery_photos")
      .select("id, filename, storage_path, width, height")
      .eq("gallery_id", gallery.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("client_gallery_selections")
      .select("photo_id")
      .eq("gallery_id", gallery.id),
  ]);

  const storagePaths = (photos ?? []).map((p) => p.storage_path);
  const signedMap = await createSignedPhotoUrlMap(storagePaths);
  const selectedIds = new Set((selections ?? []).map((s) => s.photo_id));

  return (
    <ClientGalleryViewer
      galleryId={gallery.id}
      title={gallery.title}
      description={gallery.description}
      initialStatus={gallery.status}
      maxSelections={gallery.max_selections}
      initialNote={gallery.selection_note}
      isAdmin={profile.role === "admin"}
      photos={(photos ?? []).map((p) => ({
        id: p.id,
        filename: p.filename,
        width: p.width,
        height: p.height,
        signedUrl: signedMap.get(p.storage_path) ?? null,
        selected: selectedIds.has(p.id),
      }))}
    />
  );
}
