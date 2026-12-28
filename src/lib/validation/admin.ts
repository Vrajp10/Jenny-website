import { z } from "zod";

export const ENQUIRY_STATUSES = ["new", "quoted", "booked", "closed"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const GALLERY_DB_CATEGORIES = [
  "wedding",
  "family",
  "event",
  "maternity",
  "portrait",
  "corporate",
  "editing",
] as const;
export type GalleryDbCategory = (typeof GALLERY_DB_CATEGORIES)[number];

export const enquiryUpdateSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  admin_notes: z.string().trim().max(2000).optional(),
});

export const bookedDateCreateSchema = z.object({
  event_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
  label: z.string().trim().max(120).optional().default(""),
  enquiry_id: z.string().uuid().nullable().optional(),
});

export const blogPostCreateSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(180),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug may only contain lowercase letters, numbers, and hyphens."
    ),
  category: z.string().trim().min(2, "Category is required.").max(60),
  excerpt: z.string().trim().min(2, "Excerpt is required.").max(500),
  content: z.string().trim().max(20000).optional().default(""),
  is_published: z.boolean().optional().default(false),
});

export const blogPostUpdateSchema = blogPostCreateSchema.partial();

export const galleryPhotoUpdateSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  category: z.enum(GALLERY_DB_CATEGORIES).optional(),
  alt_text: z.string().trim().max(240).optional(),
  is_published: z.boolean().optional(),
  sort_order: z.number().int().min(-9999).max(9999).optional(),
});

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const MAX_IMAGE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB matches bucket limit
