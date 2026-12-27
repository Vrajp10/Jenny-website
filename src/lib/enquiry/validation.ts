import { z } from "zod";
import { services } from "@/lib/services";

export const ALLOWED_SERVICES = services.map((s) => s.title) as [
  string,
  ...string[],
];

function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

function getTodayInIst(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export const enquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters).")
    .max(120, "Name must be 120 characters or fewer."),
  mobile: z
    .string()
    .trim()
    .transform(normalizeIndianMobile)
    .refine(
      (val) => /^[6-9][0-9]{9}$/.test(val),
      "Please enter a valid 10-digit Indian mobile number."
    ),
  email: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val.toLowerCase() : null))
    .refine(
      (val) => val === null || (val.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)),
      "Please enter a valid email address."
    ),
  service: z.enum(ALLOWED_SERVICES, {
    message: "Please choose one of the listed services.",
  }),
  eventDate: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "Please choose a valid event date.")
    .refine(
      (val) => val >= getTodayInIst(),
      "Event date cannot be in the past."
    )
    .refine((val) => {
      const today = getTodayInIst();
      const maxYear = Number(today.slice(0, 4)) + 3;
      return Number(val.slice(0, 4)) <= maxYear;
    }, "Please choose an event date within the next 3 years."),
  message: z
    .string()
    .trim()
    .max(2000, "Message must be 2000 characters or fewer.")
    .optional()
    .transform((val) => val ?? ""),
  /** Honeypot field — real users never fill this */
  website: z.string().optional().default(""),
  /** Timestamp when the form rendered (ms since epoch) for bot-speed check */
  formStartedAt: z.number().finite().optional(),
});

export type EnquiryInput = z.infer<typeof enquirySchema>;
