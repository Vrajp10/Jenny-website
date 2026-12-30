import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { GalleryShowcase } from "@/components/GalleryShowcase";
import {
  galleryCategories,
  galleryItems as placeholderItems,
  type GalleryCategory,
  type GalleryItem,
} from "@/lib/gallery";
import type { Database } from "@/lib/supabase/database.types";

export const metadata: Metadata = {
  title: "Work samples",
  description:
    "Browse wedding, pre-wedding and event photography samples from Jenny Digital Studio in Raopura, Vadodara.",
  alternates: { canonical: "/gallery" },
};

function mapCategory(dbCategory: string): GalleryCategory {
  if (dbCategory === "wedding") return "wedding";
  if (
    dbCategory === "pre-wedding" ||
    dbCategory === "family" ||
    dbCategory === "maternity" ||
    dbCategory === "portrait"
  ) {
    return "pre-wedding";
  }
  return "event";
}

function categoryLabel(cat: GalleryCategory): string {
  if (cat === "wedding") return "Wedding";
  if (cat === "pre-wedding") return "Pre-wedding";
  return "Event";
}

async function fetchPublishedGallery(): Promise<GalleryItem[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return placeholderItems;

  try {
    const supabase = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await supabase
      .from("gallery_photos")
      .select("id, title, category, storage_path, width, height, alt_text")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return placeholderItems;
    }

    return data.map((row) => {
      const cat = mapCategory(row.category);
      const w = row.width && row.width > 0 ? row.width : 4;
      const h = row.height && row.height > 0 ? row.height : 3;
      const { data: pub } = supabase.storage
        .from("public-gallery")
        .getPublicUrl(row.storage_path);

      return {
        id: row.id,
        title: row.title,
        category: cat,
        categoryLabel: categoryLabel(cat),
        orientation: h > w ? "portrait" : "landscape",
        aspectWidth: w,
        aspectHeight: h,
        src: pub.publicUrl,
        alt: row.alt_text || row.title,
      };
    });
  } catch {
    return placeholderItems;
  }
}

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const { category } = await searchParams;
  const selected = Array.isArray(category) ? category[0] : category;
  const normalizedSelected = selected === "family" ? "pre-wedding" : selected;
  const initialFilter =
    galleryCategories.find((c) => c.value === normalizedSelected)?.value ?? "all";
  const items = await fetchPublishedGallery();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8 max-w-2xl">
        <h1 className="animate-studio-rise font-heading text-4xl font-bold tracking-tight text-navy">
          Work samples
        </h1>
        <p
          style={{ animationDelay: "90ms" }}
          className="animate-studio-rise mt-3 text-lg leading-relaxed text-muted"
        >
          Filter by category and tap any frame to open the full viewer with
          swipe and keyboard navigation.
        </p>
      </div>

      <GalleryShowcase
        key={initialFilter}
        items={items}
        initialFilter={initialFilter}
      />
    </div>
  );
}
