import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const routes = [
    "",
    "/about",
    "/services",
    "/gallery",
    "/blog",
    "/booking",
    "/contact",
    "/privacy",
    "/terms",
  ];

  const lastModified = new Date();

  return routes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified,
    changeFrequency: route === "" || route === "/gallery" || route === "/blog" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/services" || route === "/gallery" || route === "/contact" ? 0.9 : 0.7,
  }));
}
