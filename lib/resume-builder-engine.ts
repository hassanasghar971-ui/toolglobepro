/* Resume Builder engine: pure functions, no DOM. */

export const MAX_ITEMS = 12;
export const MAX_LINE = 160;
export const MAX_SUMMARY = 1200;
export const MAX_BULLETS_TEXT = 3000;
export const MAX_LIST_TEXT = 1500;
export const MAX_LINKS_TEXT = 600;
export const MAX_CUSTOM_TEXT = 2000;
export const MAX_BACKUP_CHARS = 2000000;
export const MAX_PHOTO_CHARS = 250000;
export const MAX_PHOTO_FILE_MB = 15;
export const PHOTO_MAX_SIDE = 420;
export const UNDO_LIMIT = 10;

export const TEMPLATES: string[] = ["simple", "classic", "modern"];
export const FONTS: string[] = ["auto", "sans", "serif"];
export const SIZES: string[] = ["small", "medium", "large"];
export const PAPERS: string[] = ["a4", "letter"];
export const SHAPES: string[] = ["square", "round"];

export const ACCENTS = [
  { key: "black", hex: "#111827" },
  { key: "blue", hex: "#1d4ed8" },
  { key: "green", hex: "#15803d" },
  { key: "teal", hex: "#0f766e" },
  { key: "maroon", hex: "#991b1b" },
  { key: "purple", hex: "#6d28d9" },
];

export interface ResumeItem {
  id: string;
  title: string;
  org: string;
  place: string;
  start: string;
  end: string;
  current: boolean;
  bullets: string;
}

export interface Resume {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  links: string;
  summary: string;
  experience: ResumeItem[];
  education: ResumeItem[];
  projects: ResumeItem[];
  skills: string;
  certifications: string;
  languages: string;
  customTitle: string;
  customText: string;
  photo: string;
}

export interface ResumeSettings {
  template: string;
  accent: string;
  font: string;
  size: string;
  paper: string;
  educationFirst: boolean;
  showPhoto: boolean;
  photoShape: string;
  remember: boolean;
}

export interface DocLabels {
  summary: string;
  experience: string;
  education: string;
  projects: string;
  skills: string;
  certifications: string;
  languages: string;
  custom: string;
  present: string;
}

export interface DocContact {
  text: string;
  href: string;
}

export interface DocItem {
  title: string;
  org: string;
  place: string;
  dates: string;
  bullets: string[];
}

export interface DocSection {
  key: string;
  heading: string;
  kind: string;
  paragraph: string;
  items: DocItem[];
  list: string[];
}

export interface DocModel {
  name: string;
  title: string;
  contacts: DocContact[];
  photo: string;
  sections: DocSection[];
}

export interface DocHint {
  code: string;
  level: string;
  n: number;
}

export const DEFAULT_SETTINGS: ResumeSettings = {
  template: "simple",
  accent: "black",
  font: "auto",
  size: "medium",
  paper: "a4",
  educationFirst: false,
  showPhoto: true,
  photoShape: "square",
  remember: true,
};

export function emptyItem(id: string): ResumeItem {
  return { id, title: "", org: "", place: "", start: "", end: "", current: false, bullets: "" };
}

export function emptyResume(): Resume {
  return {
    name: "",
    title: "",
    email: "",
    phone: "",
    location: "",
    links: "",
    summary: "",
    experience: [emptyItem("e0")],
    education: [emptyItem("d0")],
    projects: [],
    skills: "",
    certifications: "",
    languages: "",
    customTitle: "",
    customText: "",
    photo: "",
  };
}

export function getList(r: Resume, key: string): ResumeItem[] {
  if (key === "education") return r.education;
  if (key === "projects") return r.projects;
  return r.experience;
}

export function withList(r: Resume, key: string, list: ResumeItem[]): Resume {
  if (key === "education") return { ...r, education: list };
  if (key === "projects") return { ...r, projects: list };
  return { ...r, experience: list };
}

export function accentHex(key: string): string {
  const found = ACCENTS.find((a) => a.key === key);
  return found ? found.hex : "#111827";
}

/* ---------- text helpers ---------- */

export function clean(v: string): string {
  return v.replace(/\s+/g, " ").trim();
}

export function esc(s: string): string {
  const A = String.fromCharCode(38);
  return s
    .split(A)
    .join(A + "amp;")
    .split("<")
    .join(A + "lt;")
    .split(">")
    .join(A + "gt;")
    .split('"')
    .join(A + "quot;");
}

export function splitLines(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/^[\s\-\*\u2022\u00b7\u25aa]+/, "").replace(/\s+/g, " ").trim())
    .filter((l) => l !== "");
}

export function splitSkills(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const parts = text.replace(/\r\n?/g, "\n").split(/[,;\n]+/);
  for (const p of parts) {
    const t = p.replace(/\s+/g, " ").trim();
    if (t === "") continue;
    const k = t.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(t);
  }
  return out;
}

export function isEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export function safeHref(raw: string): string {
  const t = raw.trim();
  if (t === "") return "";
  if (/\s/.test(t)) return "";
  if (/^https?:\/\/\S+$/i.test(t)) return t;
  if (t.includes(":")) return "";
  if (/^[^\s\/]+\.[^\s\/]+/.test(t)) return "https://" + t;
  return "";
}

export function displayLink(raw: string): string {
  return raw.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

export function isSafePhoto(s: string): boolean {
  const prefix = "data:image/jpeg;base64,";
  if (s.length <= prefix.length) return false;
  if (s.length > MAX_PHOTO_CHARS) return false;
  if (s.slice(0, prefix.length) !== prefix) return false;
  return /^[A-Za-z0-9+\/=]+$/.test(s.slice(prefix.length));
}

export function countWords(text: string): number {
  const t = text.trim();
  return t === "" ? 0 : t.split(/\s+/).length;
}

export function fileBase(r: Resume): string {
  const slug = clean(r.name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "")
    .slice(0, 40);
  return slug !== "" ? "resume-" + slug : "resume";
}

/* ---------- sanitising (storage, backup, example) ---------- */

function asRecord(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === "object" ? (v as Record<string, unknown>) : {};
}

function oneLine(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.replace(/[\r\n\t]+/g, " ").slice(0, max);
}

function multiLine(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.replace(/\r\n?/g, "\n").slice(0, max);
}

function pick(v: unknown, allowed: string[], fallback: string): string {
  return typeof v === "string" && allowed.includes(v) ? v : fallback;
}

function sanitizeItem(v: unknown, id: string): ResumeItem {
  const o = asRecord(v);
  return {
    id,
    title: oneLine(o.title, MAX_LINE),
    org: oneLine(o.org, MAX_LINE),
    place: oneLine(o.place, MAX_LINE),
    start: oneLine(o.start, 40),
    end: oneLine(o.end, 40),
    current: o.current === true,
    bullets: multiLine(o.bullets, MAX_BULLETS_TEXT),
  };
}

function sanitizeItems(v: unknown, tag: string): ResumeItem[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, MAX_ITEMS).map((x, i) => sanitizeItem(x, tag + i));
}

export function sanitizeResume(raw: unknown): Resume {
  const o = asRecord(raw);
  const photo = typeof o.photo === "string" && isSafePhoto(o.photo) ? o.photo : "";
  return {
    name: oneLine(o.name, MAX_LINE),
    title: oneLine(o.title, MAX_LINE),
    email: oneLine(o.email, MAX_LINE),
    phone: oneLine(o.phone, 40),
    location: oneLine(o.location, MAX_LINE),
    links: multiLine(o.links, MAX_LINKS_TEXT),
    summary: multiLine(o.summary, MAX_SUMMARY),
    experience: sanitizeItems(o.experience, "e"),
    education: sanitizeItems(o.education, "d"),
    projects: sanitizeItems(o.projects, "p"),
    skills: multiLine(o.skills, MAX_LIST_TEXT),
    certifications: multiLine(o.certifications, MAX_LIST_TEXT),
    languages: multiLine(o.languages, MAX_LIST_TEXT),
    customTitle: oneLine(o.customTitle, 60),
    customText: multiLine(o.customText, MAX_CUSTOM_TEXT),
    photo,
  };
}

export function sanitizeSettings(raw: unknown): ResumeSettings {
  const o = asRecord(raw);
  return {
    template: pick(o.template, TEMPLATES, DEFAULT_SETTINGS.template),
    accent: pick(o.accent, ACCENTS.map((a) => a.key), DEFAULT_SETTINGS.accent),
    font: pick(o.font, FONTS, DEFAULT_SETTINGS.font),
    size: pick(o.size, SIZES, DEFAULT_SETTINGS.size),
    paper: pick(o.paper, PAPERS, DEFAULT_SETTINGS.paper),
    educationFirst: o.educationFirst === true,
    showPhoto: o.showPhoto !== false,
    photoShape: pick(o.photoShape, SHAPES, DEFAULT_SETTINGS.photoShape),
    remember: o.remember !== false,
  };
}

/* ---------- document model ---------- */

function dateRange(it: ResumeItem, present: string): string {
  const s = clean(it.start);
  if (s === "" && it.current) return "";
  const e = it.current ? present : clean(it.end);
  if (s !== "" && e !== "") return s + " \u2013 " + e;
  return s !== "" ? s : e;
}

function toItems(list: ResumeItem[], present: string): DocItem[] {
  return list
    .map((it) => ({
      title: clean(it.title),
      org: clean(it.org),
      place: clean(it.place),
      dates: dateRange(it, present),
      bullets: splitLines(it.bullets),
    }))
    .filter((it) => it.title !== "" || it.org !== "" || it.bullets.length > 0);
}

export function buildModel(r: Resume, s: ResumeSettings, labels: DocLabels): DocModel {
  const contacts: DocContact[] = [];
  const email = clean(r.email);
  if (email !== "") contacts.push({ text: email, href: isEmail(email) ? "mailto:" + email : "" });
  const phone = clean(r.phone);
  if (phone !== "") contacts.push({ text: phone, href: "" });
  const place = clean(r.location);
  if (place !== "") contacts.push({ text: place, href: "" });
  for (const line of splitLines(r.links).slice(0, 6)) {
    contacts.push({ text: displayLink(line), href: safeHref(line) });
  }

  const secs: DocSection[] = [];
  const summary = r.summary.replace(/\r\n?/g, "\n").trim();
  if (summary !== "") {
    secs.push({ key: "summary", heading: labels.summary, kind: "paragraph", paragraph: summary, items: [], list: [] });
  }
  const addItems = (key: string, heading: string, items: DocItem[]) => {
    if (items.length > 0) secs.push({ key, heading, kind: "items", paragraph: "", items, list: [] });
  };
  const exp = toItems(r.experience, labels.present);
  const edu = toItems(r.education, labels.present);
  if (s.educationFirst) {
    addItems("education", labels.education, edu);
    addItems("experience", labels.experience, exp);
  } else {
    addItems("experience", labels.experience, exp);
    addItems("education", labels.education, edu);
  }
  addItems("projects", labels.projects, toItems(r.projects, labels.present));
  const skills = splitSkills(r.skills);
  if (skills.length > 0) {
    secs.push({ key: "skills", heading: labels.skills, kind: "paragraph", paragraph: skills.join(", "), items: [], list: [] });
  }
  const certs = splitLines(r.certifications);
  if (certs.length > 0) {
    secs.push({ key: "certifications", heading: labels.certifications, kind: "list", paragraph: "", items: [], list: certs });
  }
  const langs = splitSkills(r.languages);
  if (langs.length > 0) {
    secs.push({ key: "languages", heading: labels.languages, kind: "paragraph", paragraph: langs.join(", "), items: [], list: [] });
  }
  const custom = splitLines(r.customText);
  if (custom.length > 0) {
    const ct = clean(r.customTitle);
    secs.push({ key: "custom", heading: ct !== "" ? ct : labels.custom, kind: "list", paragraph: "", items: [], list: custom });
  }

  return {
    name: clean(r.name),
    title: clean(r.title),
    contacts,
    photo: s.showPhoto && isSafePhoto(r.photo) ? r.photo : "",
    sections: secs,
  };
}

export function hasContent(m: DocModel): boolean {
  return m.name !== "" || m.title !== "" || m.contacts.length > 0 || m.sections.length > 0;
}

export function buildPlainText(m: DocModel): string {
  const out: string[] = [];
  if (m.name !== "") out.push(m.name);
  if (m.title !== "") out.push(m.title);
  if (m.contacts.length > 0) out.push(m.contacts.map((c) => c.text).join(" \u00b7 "));
  for (const sec of m.sections) {
    out.push("");
    out.push(sec.heading.toUpperCase());
    if (sec.kind === "paragraph") {
      out.push(sec.paragraph);
    } else if (sec.kind === "list") {
      for (const l of sec.list) out.push("- " + l);
    } else {
      for (const it of sec.items) {
        const head = [it.title, it.org, it.place].filter((x) => x !== "").join(", ");
        out.push(it.dates !== "" ? head + " (" + it.dates + ")" : head);
        for (const b of it.bullets) out.push("- " + b);
      }
    }
  }
  return out.join("\n") + "\n";
}

export function buildHints(r: Resume, m: DocModel, words: number): DocHint[] {
  const out: DocHint[] = [];
  const email = clean(r.email);
  const phone = clean(r.phone);
  if (m.name === "") out.push({ code: "noName", level: "warn", n: 0 });
  if (email === "" && phone === "") out.push({ code: "noContact", level: "warn", n: 0 });
  if (email !== "" && !isEmail(email)) out.push({ code: "badEmail", level: "warn", n: 0 });
  const exp = m.sections.find((x) => x.key === "experience");
  const edu = m.sections.find((x) => x.key === "education");
  if (!exp && !edu) out.push({ code: "noBody", level: "warn", n: 0 });
  const sum = m.sections.find((x) => x.key === "summary");
  if (sum && sum.paragraph.length > 600) out.push({ code: "longSummary", level: "info", n: sum.paragraph.length });
  let longBullets = 0;
  let noBullets = 0;
  let noDates = 0;
  for (const sec of m.sections) {
    if (sec.kind !== "items") continue;
    const dated = sec.key === "experience" ? true : sec.key === "education";
    for (const it of sec.items) {
      for (const b of it.bullets) {
        if (b.length > 220) longBullets += 1;
      }
      if (sec.key === "experience" && it.bullets.length === 0) noBullets += 1;
      if (dated && it.dates === "") noDates += 1;
    }
  }
  if (noBullets > 0) out.push({ code: "noBullets", level: "info", n: noBullets });
  if (noDates > 0) out.push({ code: "noDates", level: "info", n: noDates });
  if (longBullets > 0) out.push({ code: "longBullet", level: "info", n: longBullets });
  if (words > 900) out.push({ code: "longDoc", level: "info", n: words });
  if (m.photo !== "") out.push({ code: "photoNote", level: "info", n: 0 });
  return out;
}

/* ---------- HTML and CSS (one renderer for preview, print and download) ---------- */

function contactHtml(c: DocContact): string {
  if (c.href !== "") {
    return '<a href="' + esc(c.href) + '" target="_blank" rel="noopener noreferrer">' + esc(c.text) + "</a>";
  }
  return "<span>" + esc(c.text) + "</span>";
}

function itemHtml(it: DocItem): string {
  let main = "";
  if (it.title !== "") main += '<span class="rb-t">' + esc(it.title) + "</span>";
  const rest = [it.org, it.place].filter((x) => x !== "").join(", ");
  if (rest !== "") main += (main !== "" ? ", " : "") + '<span class="rb-o">' + esc(rest) + "</span>";
  let h = '<div class="rb-item"><div class="rb-row"><div class="rb-main">' + main + "</div>";
  if (it.dates !== "") h += '<div class="rb-d">' + esc(it.dates) + "</div>";
  h += "</div>";
  if (it.bullets.length > 0) {
    h += '<ul class="rb-ul">' + it.bullets.map((b) => "<li>" + esc(b) + "</li>").join("") + "</ul>";
  }
  return h + "</div>";
}

export function buildBodyHtml(m: DocModel, semantic: boolean): string {
  const nameTag = semantic ? "h1" : "div";
  const headTag = semantic ? "h2" : "div";
  let left = "";
  if (m.name !== "") left += "<" + nameTag + ' class="rb-name">' + esc(m.name) + "</" + nameTag + ">";
  if (m.title !== "") left += '<div class="rb-title">' + esc(m.title) + "</div>";
  if (m.contacts.length > 0) left += '<div class="rb-contact">' + m.contacts.map(contactHtml).join("") + "</div>";
  let html = "";
  if (left !== "" || m.photo !== "") {
    html += '<div class="rb-head"><div class="rb-hl">' + left + "</div>";
    if (m.photo !== "") html += '<img class="rb-photo" src="' + esc(m.photo) + '" alt="">';
    html += "</div>";
  }
  for (const sec of m.sections) {
    html += '<div class="rb-sec"><' + headTag + ' class="rb-h">' + esc(sec.heading) + "</" + headTag + ">";
    if (sec.kind === "paragraph") {
      html += '<p class="rb-p">' + esc(sec.paragraph) + "</p>";
    } else if (sec.kind === "list") {
      html += '<ul class="rb-ul">' + sec.list.map((l) => "<li>" + esc(l) + "</li>").join("") + "</ul>";
    } else {
      html += sec.items.map(itemHtml).join("");
    }
    html += "</div>";
  }
  return html;
}

export function pageCss(paper: string): string {
  return "@page{size:" + (paper === "letter" ? "Letter" : "A4") + ";margin:14mm;}";
}

export function buildCss(s: ResumeSettings, scope: string): string {
  const accent = accentHex(s.accent);
  const modern = s.template === "modern";
  const classic = s.template === "classic";
  const serif = s.font === "serif" ? true : s.font === "sans" ? false : classic;
  const family = serif ? 'Georgia,"Times New Roman",Times,serif' : "Arial,Helvetica,sans-serif";
  const pt = s.size === "small" ? 9.5 : s.size === "large" ? 11.5 : 10.5;
  const round = s.photoShape === "round";
  const headColor = modern ? accent : "#111827";
  const headBorder = modern ? "2px solid " + accent : classic ? "1px solid " + accent : "1px solid #d1d5db";
  const rules: string[] = [];
  const add = (sel: string, body: string) => {
    rules.push(scope + sel + "{" + body + "}");
  };
  add("", "font-family:" + family + ";font-size:" + pt + "pt;line-height:1.4;color:#111827;background:#ffffff;overflow-wrap:anywhere;-webkit-print-color-adjust:exact;print-color-adjust:exact;");
  add(" .rb-head", "display:flex;align-items:flex-start;justify-content:space-between;gap:12px;");
  add(" .rb-hl", "flex:1;min-width:0;" + (classic ? "text-align:center;" : ""));
  add(" .rb-name", "margin:0;font-size:" + (classic ? "2" : "2.1") + "em;font-weight:700;line-height:1.15;color:" + (modern ? accent : "#111827") + ";");
  add(" .rb-title", "margin:3px 0 0;font-size:1.1em;color:#374151;");
  add(" .rb-contact", "display:flex;flex-wrap:wrap;gap:2px 14px;margin:6px 0 0;font-size:0.95em;color:#374151;" + (classic ? "justify-content:center;" : ""));
  add(" a", "color:inherit;text-decoration:none;");
  add(" .rb-photo", "display:block;flex:none;object-fit:cover;" + (round ? "width:28mm;height:28mm;border-radius:50%;" : "width:26mm;height:32mm;border-radius:2px;"));
  add(" .rb-sec", "margin-top:13px;");
  add(" .rb-h", "margin:0 0 5px;padding-bottom:2px;font-size:1em;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:" + headColor + ";border-bottom:" + headBorder + ";break-after:avoid;");
  add(" .rb-p", "margin:0;white-space:pre-line;");
  add(" .rb-item", "margin-top:7px;");
  add(" .rb-row", "display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 12px;break-after:avoid;");
  add(" .rb-t", "font-weight:700;");
  add(" .rb-o", "color:#374151;");
  add(" .rb-d", "color:#374151;white-space:nowrap;");
  add(" .rb-ul", "margin:3px 0 0;padding:0;padding-inline-start:1.25em;list-style:disc;");
  add(" .rb-ul li", "margin:1px 0;break-inside:avoid;");
  return rules.join("");
}

export function buildHtmlDocument(m: DocModel, s: ResumeSettings, docTitle: string, lang: string): string {
  const css =
    pageCss(s.paper) +
    "body{margin:0;background:#f3f4f6;}" +
    ".rb-page{max-width:820px;margin:0 auto;padding:24px 28px;background:#ffffff;}" +
    "@media print{body{background:#ffffff;}.rb-page{max-width:none;padding:0;}}" +
    buildCss(s, ".rb-doc");
  return (
    "<!doctype html>" +
    '<html lang="' + esc(lang) + '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    "<title>" + esc(docTitle) + "</title><style>" + css + "</style></head>" +
    '<body><div class="rb-page"><div class="rb-doc">' + buildBodyHtml(m, true) + "</div></div></body></html>"
  );
}
