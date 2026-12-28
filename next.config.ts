import type { NextConfig } from "next";

const supabaseRemotePattern = (() => {
  try {
    const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    if (raw) {
      const host = new URL(raw).hostname;
      return {
        protocol: "https" as const,
        hostname: host,
        pathname: "/storage/v1/object/**",
      };
    }
  } catch {
    // Fallback below
  }
  return {
    protocol: "https" as const,
    hostname: "*.supabase.co",
    pathname: "/storage/v1/object/**",
  };
})();

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [supabaseRemotePattern],
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/about.html", destination: "/about", permanent: true },
      { source: "/services.html", destination: "/services", permanent: true },
      { source: "/gallery.html", destination: "/gallery", permanent: true },
      { source: "/blog.html", destination: "/blog", permanent: true },
      { source: "/booking.html", destination: "/booking", permanent: true },
      { source: "/contact.html", destination: "/contact", permanent: true },
      { source: "/privacy.html", destination: "/privacy", permanent: true },
      { source: "/terms.html", destination: "/terms", permanent: true },
    ];
  },
};

export default nextConfig;
