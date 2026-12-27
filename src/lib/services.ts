export interface ServiceItem {
  slug: string;
  title: string;
  description: string;
  imageSrc: string | null;
  imageAlt: string;
  placeholderLabel: string;
  featured: boolean;
}

export const services: ServiceItem[] = [
  {
    slug: "wedding-engagement",
    title: "Wedding and engagement",
    description: "Candid and traditional photos, videos and album design.",
    imageSrc: null,
    imageAlt: "Wedding and engagement photography by Jenny Digital Studio",
    placeholderLabel: "Wedding & engagement photo placeholder",
    featured: true,
  },
  {
    slug: "events-parties",
    title: "Events and parties",
    description: "Birthdays, anniversaries and family functions.",
    imageSrc: null,
    imageAlt: "Event and party photography by Jenny Digital Studio",
    placeholderLabel: "Events & parties photo placeholder",
    featured: true,
  },
  {
    slug: "maternity-newborn",
    title: "Maternity and newborn",
    description: "Gentle shoots for parents and babies.",
    imageSrc: null,
    imageAlt: "Maternity and newborn photography by Jenny Digital Studio",
    placeholderLabel: "Maternity & newborn photo placeholder",
    featured: true,
  },
  {
    slug: "family-portraits",
    title: "Family and portraits",
    description: "Family, group and headshot photos.",
    imageSrc: null,
    imageAlt: "Family and portrait photography by Jenny Digital Studio",
    placeholderLabel: "Family & portraits photo placeholder",
    featured: false,
  },
  {
    slug: "corporate-product",
    title: "Corporate and product",
    description: "Office events and product photography.",
    imageSrc: null,
    imageAlt: "Corporate and product photography by Jenny Digital Studio",
    placeholderLabel: "Corporate & product photo placeholder",
    featured: false,
  },
  {
    slug: "photo-editing",
    title: "Photo editing",
    description: "Retouching and album layouts.",
    imageSrc: null,
    imageAlt: "Photo editing and album layout work by Jenny Digital Studio",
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
