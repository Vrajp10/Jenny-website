export interface ServiceItem {
  slug: string;
  title: string;
  description: string;
  imageSrc: string | null;
  imageAlt: string;
  imagePosition?: "top" | "center";
  placeholderLabel: string;
  featured: boolean;
}

export const services: ServiceItem[] = [
  {
    slug: "wedding-engagement",
    title: "Wedding and engagement",
    description: "Candid and traditional photos, videos and album design.",
    imageSrc: "/images/studio/wedding/19-max07848.webp",
    imageAlt: "Bride and groom smiling under warm mandap lights",
    imagePosition: "top",
    placeholderLabel: "Wedding & engagement photo placeholder",
    featured: true,
  },
  {
    slug: "events-parties",
    title: "Events and parties",
    description: "Birthdays, anniversaries and family functions.",
    imageSrc: "/images/studio/wedding/15-l-06.webp",
    imageAlt: "Traditional dancers and dhol drummers at an evening celebration",
    imagePosition: "center",
    placeholderLabel: "Events & parties photo placeholder",
    featured: true,
  },
  {
    slug: "maternity-newborn",
    title: "Maternity and newborn",
    description: "Gentle shoots for parents and babies.",
    imageSrc: "/images/studio/event/10-tr-07.webp",
    imageAlt: "Expecting mother smiling in a pastel embroidered saree outdoors",
    imagePosition: "top",
    placeholderLabel: "Maternity & newborn photo placeholder",
    featured: true,
  },
  {
    slug: "family-portraits",
    title: "Family and portraits",
    description: "Family, group and headshot photos.",
    imageSrc: "/images/studio/wedding/13-l-04.webp",
    imageAlt: "Smiling family couple exchanging floral garlands",
    imagePosition: "top",
    placeholderLabel: "Family & portraits photo placeholder",
    featured: false,
  },
  {
    slug: "corporate-product",
    title: "Corporate and product",
    description: "Office events and product photography.",
    imageSrc: null,
    imageAlt: "Corporate and product photography by Jenny Digital Studio",
    imagePosition: "center",
    placeholderLabel: "Corporate & product photo placeholder",
    featured: false,
  },
  {
    slug: "photo-editing",
    title: "Photo editing",
    description: "Retouching and album layouts.",
    imageSrc: "/images/studio/wedding/16-max06880.webp",
    imageAlt: "Retouched bridal portrait adjusting bangles before the ceremony",
    imagePosition: "top",
    placeholderLabel: "Photo editing & album layout placeholder",
    featured: false,
  },
];

export const bookingSteps = [
  {
    title: "Send an enquiry",
    description: "Tell us the service and date.",
  },
  {
    title: "Discuss your needs",
    description: "We talk about the venue, timing and style.",
  },
  {
    title: "Get a quotation",
    description: "You receive the package, price and payment terms.",
  },
  {
    title: "Confirm the date",
    description: "Pay the advance written in your quotation.",
  },
  {
    title: "Shoot day",
    description: "Our team covers your event.",
  },
  {
    title: "Select and receive",
    description: "Choose photos, then collect your album and files.",
  },
] as const;
