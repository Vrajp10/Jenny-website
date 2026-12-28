import { z } from "zod";

export const CLIENT_GALLERY_STATUSES = [
  "draft",
  "shared",
  "selection_submitted",
  "completed",
] as const;

export type ClientGalleryStatus = (typeof CLIENT_GALLERY_STATUSES)[number];

export const clientGalleryCreateSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(160),
  description: z.string().trim().max(1000).optional().default(""),
  customer_email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid customer email address.")
    .max(254),
  event_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .nullable()
    .optional(),
  max_selections: z
    .number()
    .int()
    .positive("Must be at least 1.")
    .max(5000)
    .nullable()
    .optional(),
  status: z.enum(["draft", "shared"]).optional().default("draft"),
});

export const clientGalleryUpdateSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(1000).optional(),
  customer_email: z.string().trim().toLowerCase().email().max(254).optional(),
  event_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  max_selections: z.number().int().positive().max(5000).nullable().optional(),
  status: z.enum(CLIENT_GALLERY_STATUSES).optional(),
});

export const toggleSelectionSchema = z.object({
  photo_id: z.string().uuid("Invalid photo ID."),
  selected: z.boolean(),
});

export const submitSelectionSchema = z.object({
  selection_note: z.string().trim().max(1000).optional().default(""),
});
