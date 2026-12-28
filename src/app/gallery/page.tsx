import type { Metadata } from "next";
import { GalleryShowcase } from "@/components/GalleryShowcase";
import { galleryCategories, galleryItems } from "@/lib/gallery";

export const metadata: Metadata = {
  title: "Work samples",
  description:
    "Browse wedding, family and event photography samples from Jenny Digital Studio in Raopura, Vadodara.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const { category } = await searchParams;
  const selected = Array.isArray(category) ? category[0] : category;
  const initialFilter =
    galleryCategories.find((c) => c.value === selected)?.value ?? "all";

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
        items={galleryItems}
        initialFilter={initialFilter}
      />
    </div>
  );
}
