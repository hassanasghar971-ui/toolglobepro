import type { MetadataRoute } from "next";
import { absoluteUrl, LEGAL_UPDATED_ISO } from "@/lib/site";
import { getActiveCategories, getAllTools } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const tools = getAllTools();
  const newest = tools.reduce(
    (max, t) => (t.dateModified > max ? t.dateModified : max),
    LEGAL_UPDATED_ISO,
  );

  return [
    { url: absoluteUrl("/"), lastModified: newest },
    ...getActiveCategories().map((c) => ({
      url: absoluteUrl(`/category/${c.slug}`),
      // Newest date among this category's own tools
      lastModified: tools
        .filter((t) => t.category === c.slug)
        .reduce(
          (max, t) => (t.dateModified > max ? t.dateModified : max),
          "",
        ) || LEGAL_UPDATED_ISO,
    })),
    ...tools.map((t) => ({
      url: absoluteUrl(`/tools/${t.slug}`),
      lastModified: t.dateModified,
    })),
    ...[
      "/about",
      "/contact",
      "/privacy-policy",
      "/terms-and-conditions",
      "/disclaimer",
    ].map((p) => ({
      url: absoluteUrl(p),
      lastModified: LEGAL_UPDATED_ISO,
    })),
  ];
}
