export const siteConfig = {
  name: "Jenny Digital Studio",
  tagline: "Photography and videography studio in Raopura, Vadodara.",
  description:
    "Photography and videography studio in Raopura, Vadodara with 20+ years of experience covering weddings, engagements, events, maternity, newborn, family portraits, corporate shoots, and photo editing.",
  address: {
    full: "Satguru Complex, Navrang Cinema Road, Madhvani Classes Lane, B/h Pooja Plus Showroom, Raopura, Vadodara 390001",
    streetAddress:
      "Satguru Complex, Navrang Cinema Road, Madhvani Classes Lane, B/h Pooja Plus Showroom, Raopura",
    locality: "Vadodara",
    region: "GJ",
    postalCode: "390001",
    country: "IN",
  },
  phoneDisplay: "98257 41686",
  phoneHref: "tel:+919825741686",
  phoneE164: "+919825741686",
  whatsappNumber: "919825741686",
  whatsappDefaultMessage: "Hello, I want to book a shoot",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Jenny+Digital+Studio+Raopura+Vadodara",
  googleProfileUrl: "https://share.google/p1ZojRIpirT7ewFIU",
  instagramUrl: "https://www.instagram.com/jennydigitalstudio",
  instagramHandle: "@jennydigitalstudio",
  hours: [
    {
      label: "Monday and Tuesday",
      time: "9:30 AM to 8:30 PM",
      days: ["Monday", "Tuesday"],
      opens: "09:30",
      closes: "20:30",
    },
    {
      label: "Wednesday to Saturday",
      time: "9:00 AM to 8:30 PM",
      days: ["Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "09:00",
      closes: "20:30",
    },
    {
      label: "Sunday",
      time: "9:00 AM to 1:30 PM",
      days: ["Sunday"],
      opens: "09:00",
      closes: "13:30",
    },
  ],
  ratingSummary: "Rated 4.7 on Google from 156 reviews.",
  navLinks: [
    { href: "/", label: "Home" },
    { href: "/about", label: "About" },
    { href: "/services", label: "Types of work" },
    { href: "/gallery", label: "Work samples" },
    { href: "/blog", label: "Blog" },
    { href: "/booking", label: "Booking process" },
    { href: "/contact", label: "Contact" },
  ],
} as const;

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

export function buildWhatsAppUrl(message?: string): string {
  const text = message ?? siteConfig.whatsappDefaultMessage;
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
