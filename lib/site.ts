export const BRAND = {
  from: "#4f46e5",
  to: "#06b6d4",
  dark: "#0b1020",
} as const;

const PRODUCTION_URL = "https://toolglobepro.com";

function cleanText(value?: string): string {
  return typeof value === "string" ? value.trim() : "";
}

function toOrigin(raw: string): string {
  const text = cleanText(raw);
  if (text === "") return "";
  const withProtocol = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  return withProtocol.replace(/\/+$/, "");
}

/*
  Prefer explicit NEXT_PUBLIC_SITE_URL when set so local/custom overrides
  still work, use localhost only in development, and otherwise fall back
  to the canonical production origin so preview builds do not emit
  deployment-specific canonical URLs.
*/
function resolveSiteUrl(): string {
  const explicit = toOrigin(cleanText(process.env.NEXT_PUBLIC_SITE_URL));
  if (explicit !== "") return explicit;
  if (process.env.NODE_ENV === "development") return "http://localhost:3000";
  return PRODUCTION_URL;
}

export const SITE = {
  name: "ToolGlobe Pro",
  shortName: "ToolGlobe",
  tagline: "Free Online Tools That Run in Your Browser",
  description:
    "Free online tools that run in your browser: count words, format JSON, compress images, work out loans and more. No sign-up. Most tools never upload files.",
  url: resolveSiteUrl(),
  locale: "en_US",
  owner: {
    name: "Hassan Asghar",
    email: "hassanasghar7868686@gmail.com",
    whatsapp: [
      { label: "WhatsApp 1", number: "923451098607", display: "+92 345 1098607" },
      { label: "WhatsApp 2", number: "923497726469", display: "+92 349 7726469" },
    ],
  },
} as const;

export const LEGAL_UPDATED_ISO = "2026-12-23";
export const LEGAL_UPDATED_LABEL = "December 23, 2026";

export function absoluteUrl(path = "/"): string {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}

export function whatsappLink(number: string, text?: string): string {
  const base = `https://wa.me/${number.replace(/\D/g, "")}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
