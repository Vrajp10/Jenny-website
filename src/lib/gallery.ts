export type GalleryCategory = "wedding" | "family" | "event";

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  categoryLabel: string;
  orientation: "portrait" | "landscape";
  /** Intrinsic width / height for preserving true photo proportions */
  aspectWidth: number;
  aspectHeight: number;
  src: string | null;
  alt: string;
}

export const galleryCategories: { value: "all" | GalleryCategory; label: string }[] = [
  { value: "all", label: "All" },
  { value: "wedding", label: "Wedding" },
  { value: "family", label: "Family" },
  { value: "event", label: "Event" },
];

export const galleryItems: GalleryItem[] = [
  {
    id: "wedding-1",
    title: "Wedding photo 1",
    category: "wedding",
    categoryLabel: "Wedding",
    orientation: "portrait",
    aspectWidth: 4,
    aspectHeight: 5,
    src: null,
    alt: "Wedding photo 1 placeholder",
  },
  {
    id: "wedding-2",
    title: "Wedding photo 2",
    category: "wedding",
    categoryLabel: "Wedding",
    orientation: "landscape",
    aspectWidth: 3,
    aspectHeight: 2,
    src: null,
    alt: "Wedding photo 2 placeholder",
  },
  {
    id: "wedding-3",
    title: "Wedding photo 3",
    category: "wedding",
    categoryLabel: "Wedding",
    orientation: "portrait",
    aspectWidth: 3,
    aspectHeight: 4,
    src: null,
    alt: "Wedding photo 3 placeholder",
  },
  {
    id: "family-1",
    title: "Family photo 1",
    category: "family",
    categoryLabel: "Family",
    orientation: "landscape",
    aspectWidth: 3,
    aspectHeight: 2,
    src: null,
    alt: "Family photo 1 placeholder",
  },
  {
    id: "family-2",
    title: "Family photo 2",
    category: "family",
    categoryLabel: "Family",
    orientation: "portrait",
    aspectWidth: 4,
    aspectHeight: 5,
    src: null,
    alt: "Family photo 2 placeholder",
  },
  {
    id: "family-3",
    title: "Family photo 3",
    category: "family",
    categoryLabel: "Family",
    orientation: "landscape",
    aspectWidth: 4,
    aspectHeight: 3,
    src: null,
    alt: "Family photo 3 placeholder",
  },
  {
    id: "event-1",
    title: "Event photo 1",
    category: "event",
    categoryLabel: "Event",
    orientation: "landscape",
    aspectWidth: 16,
    aspectHeight: 10,
    src: null,
    alt: "Event photo 1 placeholder",
  },
  {
    id: "event-2",
    title: "Event photo 2",
    category: "event",
    categoryLabel: "Event",
    orientation: "portrait",
    aspectWidth: 3,
    aspectHeight: 4,
    src: null,
    alt: "Event photo 2 placeholder",
  },
  {
    id: "event-3",
    title: "Event photo 3",
    category: "event",
    categoryLabel: "Event",
    orientation: "landscape",
    aspectWidth: 3,
    aspectHeight: 2,
    src: null,
    alt: "Event photo 3 placeholder",
  },
];
