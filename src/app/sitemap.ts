import type { MetadataRoute } from "next";

const siteUrl = "https://brightlife-engineering-works.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/services`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteUrl}/electrical`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/security`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/network`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/fire`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/automation`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/mep`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/projects`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/contact`, changeFrequency: "yearly", priority: 0.7 },
  ];
}
