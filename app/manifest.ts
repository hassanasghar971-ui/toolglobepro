import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: "ToolGlobe",
    description: SITE.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["utilities", "productivity"],
    icons: [
      { src: "/pwa-icon-192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon-512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon-maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Image to PDF", url: "/tools/image-to-pdf-converter" },
      { name: "QR Code Generator", url: "/tools/qr-code-generator" },
      { name: "Percentage Calculator", url: "/tools/percentage-calculator" },
      { name: "Word Counter", url: "/tools/word-counter" },
    ],
  };
}
