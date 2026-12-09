export const MAX_LINKS = 30;
export const MAX_SOCIALS = 10;
export const MAX_NAME = 60;
export const MAX_HANDLE = 40;
export const MAX_BIO = 300;
export const MAX_TITLE = 80;
export const MAX_URL = 2000;
export const MAX_PAGE_TITLE = 70;
export const MAX_DESCRIPTION = 160;
export const MAX_AVATAR_BYTES = 25 * 1024 * 1024;
export const MAX_PROJECT_BYTES = 2 * 1024 * 1024;
export const MAX_BULK_CHARS = 20000;
export const AVATAR_SIZE = 320;

export interface Choice {
  id: string;
  name: string;
}

export interface Theme {
  id: string;
  name: string;
  bg: string;
  solid: string;
  text: string;
  sub: string;
  btnBg: string;
  btnText: string;
  btnBorder: string;
  accent: string;
}

export interface Shape {
  id: string;
  name: string;
  radius: string;
  outline: boolean;
}

export interface FontChoice {
  id: string;
  name: string;
  stack: string;
}

export interface SocialKind {
  id: string;
  name: string;
  mode: string;
  base: string;
  hint: string;
}

export interface LinkItem {
  id: string;
  title: string;
  url: string;
  emoji: string;
  featured: boolean;
}

export interface SocialItem {
  id: string;
  kind: string;
  value: string;
}

export interface Profile {
  name: string;
  handle: string;
  bio: string;
  avatar: string;
  links: LinkItem[];
  socials: SocialItem[];
  themeId: string;
  shape: string;
  fontId: string;
  align: string;
  avatarShape: string;
  accent: string;
  pageTitle: string;
  description: string;
  lang: string;
  credit: boolean;
  embed: boolean;
}

export interface ProfilePatch {
  name?: string;
  handle?: string;
  bio?: string;
  avatar?: string;
  links?: LinkItem[];
  socials?: SocialItem[];
  themeId?: string;
  shape?: string;
  fontId?: string;
  align?: string;
  avatarShape?: string;
  accent?: string;
  pageTitle?: string;
  description?: string;
  lang?: string;
  credit?: boolean;
  embed?: boolean;
}

export interface BulkResult {
  links: LinkItem[];
  skipped: number;
}

export interface ProjectResult {
  ok: boolean;
  message: string;
  profile: Profile;
}

export const THEMES: Theme[] = [
  { id: "light", name: "Clean light", bg: "#f8fafc", solid: "#f8fafc", text: "#0f172a", sub: "#475569", btnBg: "#ffffff", btnText: "#0f172a", btnBorder: "#cbd5e1", accent: "#2563eb" },
  { id: "midnight", name: "Midnight", bg: "#0b1020", solid: "#0b1020", text: "#f1f5f9", sub: "#94a3b8", btnBg: "#1e293b", btnText: "#f1f5f9", btnBorder: "#334155", accent: "#38bdf8" },
  { id: "sunset", name: "Sunset", bg: "linear-gradient(160deg,#ffd6c9,#ffb3c6 60%,#ff9fb5)", solid: "#ffc2cd", text: "#2b0a14", sub: "#5b2338", btnBg: "#ffffff", btnText: "#2b0a14", btnBorder: "rgba(43,10,20,0.15)", accent: "#d6336c" },
  { id: "ocean", name: "Ocean", bg: "linear-gradient(160deg,#0f4c75,#1b6ca8 60%,#3282b8)", solid: "#1b6ca8", text: "#ffffff", sub: "#d6e9f8", btnBg: "rgba(255,255,255,0.14)", btnText: "#ffffff", btnBorder: "rgba(255,255,255,0.35)", accent: "#bbe1fa" },
  { id: "forest", name: "Forest", bg: "#14281d", solid: "#14281d", text: "#e8f5e9", sub: "#a5d6a7", btnBg: "#1f3d2b", btnText: "#e8f5e9", btnBorder: "#2e5a40", accent: "#66bb6a" },
  { id: "peach", name: "Peach cream", bg: "#fff4e6", solid: "#fff4e6", text: "#3d2b1f", sub: "#7a5a45", btnBg: "#ffffff", btnText: "#3d2b1f", btnBorder: "#f1c9a5", accent: "#e8590c" },
  { id: "lavender", name: "Lavender", bg: "linear-gradient(160deg,#ede9fe,#ddd6fe)", solid: "#ddd6fe", text: "#2e1065", sub: "#5b21b6", btnBg: "#ffffff", btnText: "#2e1065", btnBorder: "#c4b5fd", accent: "#7c3aed" },
  { id: "mono", name: "Black and white", bg: "#ffffff", solid: "#ffffff", text: "#000000", sub: "#444444", btnBg: "#000000", btnText: "#ffffff", btnBorder: "#000000", accent: "#000000" },
  { id: "neon", name: "Neon night", bg: "#0a0a0f", solid: "#0a0a0f", text: "#f5f5f5", sub: "#a1a1aa", btnBg: "#14141c", btnText: "#f5f5f5", btnBorder: "#22d3ee", accent: "#22d3ee" },
  { id: "rose", name: "Rose", bg: "#fff1f2", solid: "#fff1f2", text: "#4c0519", sub: "#9f1239", btnBg: "#be123c", btnText: "#ffffff", btnBorder: "#be123c", accent: "#be123c" },
  { id: "gold", name: "Charcoal gold", bg: "#1c1917", solid: "#1c1917", text: "#fafaf9", sub: "#a8a29e", btnBg: "#292524", btnText: "#fafaf9", btnBorder: "#ca8a04", accent: "#eab308" },
  { id: "sky", name: "Sky", bg: "linear-gradient(180deg,#e0f2fe,#f0f9ff)", solid: "#e0f2fe", text: "#0c4a6e", sub: "#0369a1", btnBg: "#0284c7", btnText: "#ffffff", btnBorder: "#0284c7", accent: "#0284c7" },
];

export const SHAPES: Shape[] = [
  { id: "pill", name: "Pill", radius: "999px", outline: false },
  { id: "round", name: "Rounded", radius: "14px", outline: false },
  { id: "square", name: "Square", radius: "4px", outline: false },
  { id: "outline", name: "Outline", radius: "999px", outline: true },
];

export const FONTS: FontChoice[] = [
  { id: "system", name: "Clean sans", stack: "system-ui,-apple-system,'Segoe UI',Roboto,'Noto Naskh Arabic',sans-serif" },
  { id: "serif", name: "Serif", stack: "Georgia,'Times New Roman',serif" },
  { id: "rounded", name: "Rounded", stack: "ui-rounded,'Nunito','Trebuchet MS',system-ui,sans-serif" },
  { id: "mono", name: "Typewriter", stack: "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" },
  { id: "urdu", name: "Urdu friendly", stack: "'Noto Nastaliq Urdu','Jameel Noori Nastaleeq','Noto Naskh Arabic',system-ui,serif" },
];

export const ALIGNS: Choice[] = [
  { id: "center", name: "Centred" },
  { id: "left", name: "Left" },
];

export const AVATAR_SHAPES: Choice[] = [
  { id: "circle", name: "Circle" },
  { id: "soft", name: "Rounded square" },
  { id: "none", name: "No photo" },
];

export const LANGS: Choice[] = [
  { id: "en", name: "English" },
  { id: "ur", name: "Urdu" },
  { id: "ar", name: "Arabic" },
];

export const SOCIAL_KINDS: SocialKind[] = [
  { id: "instagram", name: "Instagram", mode: "handle", base: "https://instagram.com/", hint: "yourname or @yourname" },
  { id: "tiktok", name: "TikTok", mode: "handle", base: "https://www.tiktok.com/@", hint: "yourname" },
  { id: "youtube", name: "YouTube", mode: "handle", base: "https://www.youtube.com/@", hint: "your channel handle" },
  { id: "x", name: "X", mode: "handle", base: "https://x.com/", hint: "yourname" },
  { id: "facebook", name: "Facebook", mode: "handle", base: "https://facebook.com/", hint: "your page name" },
  { id: "linkedin", name: "LinkedIn", mode: "handle", base: "https://www.linkedin.com/in/", hint: "your profile name" },
  { id: "threads", name: "Threads", mode: "handle", base: "https://www.threads.net/@", hint: "yourname" },
  { id: "snapchat", name: "Snapchat", mode: "handle", base: "https://www.snapchat.com/add/", hint: "yourname" },
  { id: "telegram", name: "Telegram", mode: "handle", base: "https://t.me/", hint: "yourname" },
  { id: "github", name: "GitHub", mode: "handle", base: "https://github.com/", hint: "yourname" },
  { id: "whatsapp", name: "WhatsApp", mode: "phone", base: "", hint: "923001234567 (country code, no + and no 0)" },
  { id: "email", name: "Email", mode: "email", base: "", hint: "you@example.com" },
  { id: "website", name: "Website", mode: "url", base: "", hint: "example.com" },
];

const BLOCKED_SCHEMES = ["javascript:", "data:", "vbscript:", "file:", "blob:", "about:"];
const ALLOWED_PROTOCOLS = ["http:", "https:", "mailto:", "tel:"];
const AVATAR_PREFIXES = ["data:image/jpeg;base64,", "data:image/png;base64,", "data:image/webp;base64,"];
const CSP_CONTENT = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
const PROJECT_MARKER = 'id="tgp-project">';
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

let idCounter = 0;

export function makeId(): string {
  idCounter += 1;
  return "i" + Date.now().toString(36) + idCounter.toString(36) + Math.floor(Math.random() * 46656).toString(36);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return String(bytes) + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export function themeById(id: string): Theme {
  return THEMES.find((t) => t.id === id) ?? (THEMES[0] as Theme);
}

export function shapeById(id: string): Shape {
  return SHAPES.find((s) => s.id === id) ?? (SHAPES[0] as Shape);
}

export function fontById(id: string): FontChoice {
  return FONTS.find((f) => f.id === id) ?? (FONTS[0] as FontChoice);
}

export function socialKindById(id: string): SocialKind {
  return SOCIAL_KINDS.find((k) => k.id === id) ?? (SOCIAL_KINDS[0] as SocialKind);
}

export function accentOf(profile: Profile): string {
  return /^#[0-9a-fA-F]{6}$/.test(profile.accent) ? profile.accent : themeById(profile.themeId).accent;
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return { r: Math.floor(n / 65536) % 256, g: Math.floor(n / 256) % 256, b: n % 256 };
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function readableOn(hex: string): string {
  const rgb = hexToRgb(hex);
  const lum = 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
  return lum > 0.179 ? "#111111" : "#ffffff";
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function oneLine(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  const flat = value.replace(CONTROL, "").replace(/[\r\n\t]+/g, " ").trim();
  return Array.from(flat).slice(0, max).join("");
}

function multiLine(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  const flat = value.replace(CONTROL, "").replace(/\r\n?/g, "\n");
  return Array.from(flat).slice(0, max).join("");
}

function cleanEmoji(value: unknown): string {
  if (typeof value !== "string") return "";
  return Array.from(value.replace(CONTROL, "").replace(/\s+/g, "")).slice(0, 8).join("");
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

export function normaliseUrl(raw: string): string {
  const value = raw.trim();
  if (value === "") return "";
  if (value.length > MAX_URL) return "";
  if (/[\u0000-\u001f\u007f]/.test(value)) return "";
  const lower = value.toLowerCase();
  for (const bad of BLOCKED_SCHEMES) {
    if (lower.startsWith(bad)) return "";
  }
  let candidate = value;
  if (lower.startsWith("tel:")) {
    const digits = value.slice(4).replace(/[^\d+]/g, "");
    if (digits.replace(/\D/g, "").length < 5) return "";
    candidate = "tel:" + digits;
  } else if (lower.startsWith("mailto:")) {
    const address = value.slice(7).split("?")[0] ?? "";
    if (!isEmail(address)) return "";
  } else if (/\s/.test(value)) {
    return "";
  } else if (lower.startsWith("http://")) {
    candidate = value;
  } else if (lower.startsWith("https://")) {
    candidate = value;
  } else if (value.startsWith("//")) {
    candidate = "https:" + value;
  } else {
    candidate = "https://" + value;
  }
  try {
    const parsed = new URL(candidate);
    if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) return "";
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      if (parsed.hostname.indexOf(".") < 1) return "";
    }
    return parsed.href;
  } catch {
    return "";
  }
}

export function socialUrl(kindId: string, value: string): string {
  const kind = socialKindById(kindId);
  const v = value.trim();
  if (v === "") return "";
  if (kind.mode === "email") {
    return normaliseUrl(v.toLowerCase().startsWith("mailto:") ? v : "mailto:" + v);
  }
  if (kind.mode === "url") return normaliseUrl(v);
  if (v.toLowerCase().startsWith("http")) return normaliseUrl(v);
  if (kind.mode === "phone") {
    const digits = v.replace(/\D/g, "");
    if (digits.startsWith("0")) return "";
    return digits.length >= 8 && digits.length <= 15 ? "https://wa.me/" + digits : "";
  }
  if (v.indexOf("/") >= 0) return normaliseUrl(v);
  const handle = v.replace(/^@+/, "");
  return /^[A-Za-z0-9._-]{1,64}$/.test(handle) ? kind.base + handle : "";
}

function hostOf(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "mailto:") return parsed.pathname;
    if (parsed.protocol === "tel:") return parsed.pathname;
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function safeAvatar(value: string): string {
  const prefix = AVATAR_PREFIXES.find((p) => value.startsWith(p));
  if (prefix === undefined) return "";
  const rest = value.slice(prefix.length);
  if (rest.length === 0) return "";
  if (rest.length > 900000) return "";
  return /^[A-Za-z0-9+\/=]+$/.test(rest) ? value : "";
}

export function emptyProfile(): Profile {
  return {
    name: "",
    handle: "",
    bio: "",
    avatar: "",
    links: [],
    socials: [],
    themeId: "light",
    shape: "pill",
    fontId: "system",
    align: "center",
    avatarShape: "circle",
    accent: "",
    pageTitle: "",
    description: "",
    lang: "en",
    credit: false,
    embed: true,
  };
}

export function exampleProfile(): Profile {
  const base = emptyProfile();
  base.name = "Ayesha Khan";
  base.handle = "@ayesha.creates";
  base.bio = "Photographer and storyteller from Lahore.\nNew posts every week. Bookings open for 2027.";
  base.themeId = "peach";
  base.links = [
    { id: makeId(), emoji: "\u{1F4F8}", title: "Portfolio", url: "https://example.com/portfolio", featured: true },
    { id: makeId(), emoji: "\u{1F3AC}", title: "Latest video", url: "https://example.com/video", featured: false },
    { id: makeId(), emoji: "\u{1F6CD}", title: "Shop my presets", url: "https://example.com/shop", featured: false },
    { id: makeId(), emoji: "\u2709", title: "Book a shoot", url: "mailto:hello@example.com", featured: false },
  ];
  base.socials = [
    { id: makeId(), kind: "instagram", value: "yourname" },
    { id: makeId(), kind: "youtube", value: "yourchannel" },
    { id: makeId(), kind: "whatsapp", value: "923001234567" },
  ];
  return base;
}

function pickId(value: unknown, allowed: string[], fallback: string): string {
  return typeof value === "string" && allowed.includes(value) ? value : fallback;
}

export function cleanProfile(raw: unknown): Profile {
  const src = (raw ?? {}) as { [key: string]: unknown };
  const base = emptyProfile();
  const linksRaw = Array.isArray(src["links"]) ? src["links"] : [];
  const links: LinkItem[] = [];
  for (const entry of linksRaw) {
    if (links.length >= MAX_LINKS) break;
    const item = (entry ?? {}) as { [key: string]: unknown };
    links.push({
      id: makeId(),
      title: oneLine(item["title"], MAX_TITLE),
      url: oneLine(item["url"], MAX_URL),
      emoji: cleanEmoji(item["emoji"]),
      featured: item["featured"] === true,
    });
  }
  const socialsRaw = Array.isArray(src["socials"]) ? src["socials"] : [];
  const kindIds = SOCIAL_KINDS.map((k) => k.id);
  const socials: SocialItem[] = [];
  for (const entry of socialsRaw) {
    if (socials.length >= MAX_SOCIALS) break;
    const item = (entry ?? {}) as { [key: string]: unknown };
    socials.push({
      id: makeId(),
      kind: pickId(item["kind"], kindIds, "website"),
      value: oneLine(item["value"], MAX_URL),
    });
  }
  const accentRaw = typeof src["accent"] === "string" ? src["accent"] : "";
  const avatarRaw = typeof src["avatar"] === "string" ? src["avatar"] : "";
  return {
    name: oneLine(src["name"], MAX_NAME),
    handle: oneLine(src["handle"], MAX_HANDLE),
    bio: multiLine(src["bio"], MAX_BIO),
    avatar: safeAvatar(avatarRaw),
    links: links,
    socials: socials,
    themeId: pickId(src["themeId"], THEMES.map((t) => t.id), base.themeId),
    shape: pickId(src["shape"], SHAPES.map((s) => s.id), base.shape),
    fontId: pickId(src["fontId"], FONTS.map((f) => f.id), base.fontId),
    align: pickId(src["align"], ALIGNS.map((a) => a.id), base.align),
    avatarShape: pickId(src["avatarShape"], AVATAR_SHAPES.map((a) => a.id), base.avatarShape),
    accent: /^#[0-9a-fA-F]{6}$/.test(accentRaw) ? accentRaw : "",
    pageTitle: oneLine(src["pageTitle"], MAX_PAGE_TITLE),
    description: oneLine(src["description"], MAX_DESCRIPTION),
    lang: pickId(src["lang"], LANGS.map((l) => l.id), base.lang),
    credit: src["credit"] === true,
    embed: src["embed"] === false ? false : true,
  };
}

export function parseBulkLinks(raw: string): BulkResult {
  const links: LinkItem[] = [];
  let skipped = 0;
  const lines = raw.slice(0, MAX_BULK_CHARS).split(/\r?\n/);
  for (const lineRaw of lines) {
    const line = lineRaw.trim();
    if (line === "") continue;
    if (links.length >= MAX_LINKS) {
      skipped += 1;
      continue;
    }
    const parts = line.split(/\s+/);
    const last = parts[parts.length - 1] ?? "";
    let url = normaliseUrl(last);
    let title = parts.slice(0, -1).join(" ");
    if (url === "") {
      const first = parts[0] ?? "";
      const alt = normaliseUrl(first);
      if (alt !== "") {
        if (parts.length > 1) {
          url = alt;
          title = parts.slice(1).join(" ");
        }
      }
    }
    if (url === "") {
      skipped += 1;
      continue;
    }
    const cleaned = title.replace(/[\s:\-,]+$/, "").trim();
    links.push({
      id: makeId(),
      title: oneLine(cleaned === "" ? hostOf(url) : cleaned, MAX_TITLE),
      url: url,
      emoji: "",
      featured: false,
    });
  }
  return { links: links, skipped: skipped };
}

export function checkProfile(profile: Profile): string[] {
  const out: string[] = [];
  if (profile.name.trim() === "") {
    out.push("Add a name so visitors know whose page this is.");
  }
  let good = 0;
  let bad = 0;
  let dupes = 0;
  let untitled = 0;
  const seen = new Set<string>();
  for (const link of profile.links) {
    const url = normaliseUrl(link.url);
    if (url === "") {
      bad += 1;
      continue;
    }
    good += 1;
    if (link.title.trim() === "") untitled += 1;
    if (seen.has(url)) {
      dupes += 1;
    } else {
      seen.add(url);
    }
  }
  if (good === 0) out.push("Add at least one valid link. A page with no links is not much use.");
  if (bad > 0) out.push(String(bad) + " link(s) have an address that is not valid and will be left out.");
  if (untitled > 0) out.push(String(untitled) + " link(s) have no button text, so the website name will be shown.");
  if (dupes > 0) out.push(String(dupes) + " link(s) point to an address that is already used above.");
  let badSocial = 0;
  for (const item of profile.socials) {
    if (socialUrl(item.kind, item.value) === "") badSocial += 1;
  }
  if (badSocial > 0) out.push(String(badSocial) + " social button(s) are empty or not valid and will be left out.");
  return out;
}

function linkHtml(link: LinkItem, preview: boolean): string {
  const url = normaliseUrl(link.url);
  if (url === "") return "";
  const title = link.title.trim() !== "" ? link.title.trim() : hostOf(url);
  const emoji = cleanEmoji(link.emoji);
  const web = url.startsWith("http");
  const href = preview ? "#" : escapeHtml(url);
  const target = preview ? "" : web ? ' target="_blank" rel="noopener noreferrer"' : "";
  const icon = emoji !== "" ? '<span aria-hidden="true">' + escapeHtml(emoji) + "</span>" : "";
  return (
    '<li><a class="btn' + (link.featured ? " feat" : "") + '" href="' + href + '"' + target + ">" +
    icon + '<span dir="auto">' + escapeHtml(title) + "</span></a></li>"
  );
}

function socialHtml(item: SocialItem, preview: boolean): string {
  const url = socialUrl(item.kind, item.value);
  if (url === "") return "";
  const kind = socialKindById(item.kind);
  const web = url.startsWith("http");
  const href = preview ? "#" : escapeHtml(url);
  const target = preview ? "" : web ? ' target="_blank" rel="noopener noreferrer"' : "";
  return '<li><a href="' + href + '"' + target + ">" + escapeHtml(kind.name) + "</a></li>";
}

export function buildHtml(profile: Profile, preview: boolean, origin: string): string {
  const theme = themeById(profile.themeId);
  const shape = shapeById(profile.shape);
  const font = fontById(profile.fontId);
  const accent = accentOf(profile);
  const accentText = readableOn(accent);
  const left = profile.align === "left";
  const name = profile.name.trim();
  const handle = profile.handle.trim();
  const bio = profile.bio.trim();
  const flatBio = bio.replace(/\s+/g, " ");
  const pageTitle =
    profile.pageTitle.trim() !== "" ? profile.pageTitle.trim() : name !== "" ? name : "My links";
  const description =
    profile.description.trim() !== ""
      ? profile.description.trim()
      : flatBio !== ""
        ? flatBio.slice(0, 150)
        : "Links and contact details.";
  const lang = pickId(profile.lang, LANGS.map((l) => l.id), "en");
  const fill = shape.outline ? "transparent" : theme.btnBg;
  const border = shape.outline ? accent : theme.btnBorder;
  const btnText = shape.outline ? theme.text : theme.btnText;
  const avatarRadius = profile.avatarShape === "soft" ? "24px" : "50%";
  const side = left ? "flex-start" : "center";

  const css = [
    "*{box-sizing:border-box}",
    "html{-webkit-text-size-adjust:100%}",
    "body{margin:0;min-height:100vh;background:" + theme.bg + ";background-attachment:fixed;color:" + theme.text + ";font-family:" + font.stack + ";line-height:1.5}",
    ".wrap{max-width:480px;margin:0 auto;padding:40px 20px 56px;text-align:" + (left ? "left" : "center") + "}",
    ".avatar{display:block;width:104px;height:104px;object-fit:cover;margin:0 " + (left ? "0" : "auto") + " 16px;border-radius:" + avatarRadius + ";border:3px solid " + accent + "}",
    "h1{margin:0;font-size:1.5rem;line-height:1.25}",
    ".handle{margin:4px 0 0;color:" + theme.sub + ";font-size:.95rem}",
    ".bio{margin:12px 0 0;color:" + theme.sub + ";white-space:pre-line}",
    ".socials{display:flex;flex-wrap:wrap;gap:8px;justify-content:" + side + ";margin:20px 0 0;padding:0;list-style:none}",
    ".socials a{display:inline-block;padding:6px 14px;border-radius:999px;border:1px solid " + theme.btnBorder + ";background:" + theme.btnBg + ";color:" + theme.btnText + ";text-decoration:none;font-size:.875rem}",
    ".links{margin:28px 0 0;padding:0;list-style:none}",
    ".links li{margin:0 0 12px}",
    ".btn{display:flex;align-items:center;justify-content:" + side + ";gap:10px;min-height:52px;padding:12px 20px;border-radius:" + shape.radius + ";border:2px solid " + border + ";background:" + fill + ";color:" + btnText + ";text-decoration:none;font-weight:600;transition:transform .15s ease}",
    ".btn:hover{transform:translateY(-2px)}",
    ".btn:focus-visible,.socials a:focus-visible{outline:3px solid " + accent + ";outline-offset:3px}",
    ".btn.feat{background:" + accent + ";border-color:" + accent + ";color:" + accentText + "}",
    ".foot{margin:36px 0 0;font-size:.8rem;color:" + theme.sub + "}",
    ".foot a{color:" + theme.sub + "}",
    "@media (prefers-reduced-motion:reduce){.btn{transition:none}.btn:hover{transform:none}}",
  ];

  const parts: string[] = [];
  parts.push("<!doctype html>");
  parts.push('<html lang="' + lang + '">');
  parts.push("<head>");
  parts.push('<meta charset="utf-8">');
  parts.push('<meta name="viewport" content="width=device-width,initial-scale=1">');
  parts.push('<meta http-equiv="Content-Security-Policy" content="' + CSP_CONTENT + '">');
  parts.push("<title>" + escapeHtml(pageTitle) + "</title>");
  parts.push('<meta name="description" content="' + escapeHtml(description) + '">');
  parts.push('<meta name="theme-color" content="' + theme.solid + '">');
  parts.push('<meta property="og:type" content="website">');
  parts.push('<meta property="og:title" content="' + escapeHtml(pageTitle) + '">');
  parts.push('<meta property="og:description" content="' + escapeHtml(description) + '">');
  parts.push('<meta name="twitter:card" content="summary">');
  parts.push("<style>");
  parts.push(css.join("\n"));
  parts.push("</style>");
  parts.push("</head>");
  parts.push("<body>");
  parts.push('<main class="wrap">');

  const avatar = safeAvatar(profile.avatar);
  if (avatar !== "") {
    if (profile.avatarShape !== "none") {
      parts.push(
        '<img class="avatar" src="' + avatar + '" alt="' + escapeHtml(name !== "" ? name : "Profile photo") + '" width="104" height="104">'
      );
    }
  }
  if (name !== "") parts.push('<h1 dir="auto">' + escapeHtml(name) + "</h1>");
  if (handle !== "") parts.push('<p class="handle" dir="auto">' + escapeHtml(handle) + "</p>");
  if (bio !== "") parts.push('<p class="bio" dir="auto">' + escapeHtml(bio) + "</p>");

  const socialItems = profile.socials.map((s) => socialHtml(s, preview)).filter((s) => s !== "");
  if (socialItems.length > 0) {
    parts.push('<ul class="socials">' + socialItems.join("") + "</ul>");
  }
  const linkItems = profile.links.map((l) => linkHtml(l, preview)).filter((s) => s !== "");
  if (linkItems.length > 0) {
    parts.push('<ul class="links">' + linkItems.join("") + "</ul>");
  }
  if (profile.credit) {
    const creditLink =
      origin !== ""
        ? '<a href="' + escapeHtml(origin + "/tools/link-in-bio-page-builder") + '"' + (preview ? "" : ' target="_blank" rel="noopener noreferrer"') + ">ToolGlobe Pro</a>"
        : "ToolGlobe Pro";
    parts.push('<p class="foot">Made with ' + creditLink + "</p>");
  }
  parts.push("</main>");
  if (!preview) {
    if (profile.embed) {
      const json = JSON.stringify({ app: "ToolGlobe Pro Link Page", version: 1, profile: profile }).replace(/</g, "\\u003c");
      parts.push('<script type="application/json" id="tgp-project">' + json + "</script>");
    }
  }
  parts.push("</body>");
  parts.push("</html>");
  return parts.join("\n") + "\n";
}

export function projectJson(profile: Profile): string {
  return JSON.stringify(
    { app: "ToolGlobe Pro Link Page", version: 1, saved: new Date().toISOString(), profile: profile },
    null,
    2
  );
}

export function parseProject(text: string): ProjectResult {
  const fail = (message: string): ProjectResult => ({ ok: false, message: message, profile: emptyProfile() });
  const trimmed = text.trim();
  if (trimmed === "") return fail("There is nothing to open. Choose a file or paste the project text.");
  let jsonText = "";
  if (trimmed.charAt(0) === "{") {
    jsonText = trimmed;
  } else {
    const at = trimmed.indexOf(PROJECT_MARKER);
    if (at < 0) {
      return fail("That file has no edit data. Use the .json project, or a page exported with Include edit data switched on.");
    }
    const start = at + PROJECT_MARKER.length;
    const end = trimmed.indexOf("</script>", start);
    if (end < 0) return fail("The edit data in that page is damaged.");
    jsonText = trimmed.slice(start, end);
  }
  try {
    const data = JSON.parse(jsonText) as unknown;
    const holder = (data ?? {}) as { [key: string]: unknown };
    const profile = cleanProfile(holder["profile"] ?? data);
    if (profile.name === "") {
      if (profile.links.length === 0) {
        if (profile.avatar === "") return fail("No page data was found in that file.");
      }
    }
    return { ok: true, message: "Loaded.", profile: profile };
  } catch {
    return fail("That file could not be read as a project. Try downloading it again.");
  }
}

export function slugFor(profile: Profile): string {
  const base = profile.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
  return base === "" ? "my-links" : base.slice(0, 40);
}
