import type { MetadataRoute } from "next";
import { business } from "@/content/business";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: business.siteUrl, changeFrequency: "monthly", priority: 1 }];
}
