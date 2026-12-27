export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
}

export const blogPosts: BlogPost[] = [
  {
    slug: "getting-ready-for-a-wedding-shoot",
    title: "Getting ready for a wedding shoot",
    excerpt:
      "Share the function timings early, list the family photos you must have, and choose one relative to help gather people.",
    category: "Weddings",
  },
  {
    slug: "what-to-wear-for-family-photos",
    title: "What to wear for family photos",
    excerpt:
      "Pick two or three colours that go well together. Avoid large logos, and wear clothes you can sit and move in.",
    category: "Family",
  },
  {
    slug: "planning-a-newborn-shoot",
    title: "Planning a newborn shoot",
    excerpt:
      "Keep the room warm, feed the baby before starting, and leave extra time for breaks.",
    category: "Newborn",
  },
];
