export const SETTINGS_KEY = "tgp-robots-settings";
export const MAX_RULE_LINES = 100;
export const MAX_SITEMAP_LINES = 20;
export const MAX_URLS = 10000;
export const MAX_URL_INPUT = 1000000;
export const MAX_ROBOTS_INPUT = 200000;
export const MAX_TEST_PATHS = 200;
export const MAX_BOX = 20000;
export const MAX_URL_LENGTH = 2048;

export const TAB_IDS: string[] = ["builder", "tester", "sitemap"];
export const PRESET_IDS: string[] = ["allowAll", "blockAll", "wordpress", "shop", "app"];
export const FREQ_IDS: string[] = ["", "always", "hourly", "daily", "weekly", "monthly", "yearly", "never"];
export const PRIORITY_IDS: string[] = ["", "1.0", "0.8", "0.5", "0.3"];
export const LASTMOD_IDS: string[] = ["none", "today", "date"];
export const BOT_IDS: string[] = ["Googlebot", "Bingbot", "GPTBot", "*", "custom"];
export const AI_BOTS: string[] = [
  "GPTBot",
  "ChatGPT-User",
  "CCBot",
  "Google-Extended",
  "ClaudeBot",
  "anthropic-ai",
  "PerplexityBot",
  "Bytespider",
  "Applebot-Extended",
];
const ASSET_ENDS: string[] = [".js", ".js$", ".css", ".css$"];
const ASSET_DIRS: string[] = ["/_next/", "/wp-content/", "/assets/", "/static/", "/js/", "/css/"];

export const EXAMPLE_PATHS: string[] = [
  "/",
  "/blog/hello-world/",
  "/wp-admin/",
  "/wp-admin/admin-ajax.php",
  "/?s=shoes",
  "/search/red-shoes",
];
export const EXAMPLE_BASE = "https://example.com";
export const EXAMPLE_URLS: string[] = [
  "https://example.com/",
  "https://example.com/about",
  "/blog/hello-world",
  "example.com/contact",
  "https://example.com/about",
  "not a url",
];

export interface PresetData {
  disallow: string;
  allow: string;
}

export interface Settings {
  agent: string;
  disallow: string;
  allow: string;
  delay: string;
  sitemaps: string;
  blockAi: boolean;
  base: string;
  freq: string;
  priority: string;
  lastmodMode: string;
  lastmodDate: string;
  keepQuery: boolean;
}

export interface Problem {
  id: string;
  level: string;
}

export interface UrlLines {
  good: string[];
  bad: string[];
}

export interface Rule {
  allow: boolean;
  path: string;
}

export interface Group {
  agents: string[];
  rules: Rule[];
  delay: string;
  started: boolean;
}

export interface Parsed {
  groups: Group[];
  sitemaps: string[];
  ruleCount: number;
  ignored: number;
}

export interface Picked {
  token: string;
  groups: Group[];
}

export interface Verdict {
  allowed: boolean;
  rule: string;
  kind: string;
}

export interface SitemapOptions {
  base: string;
  freq: string;
  priority: string;
  lastmod: string;
  keepQuery: boolean;
}

export interface SitemapResult {
  xml: string;
  txt: string;
  urls: string[];
  skippedCount: number;
  skippedExamples: string[];
  duplicates: number;
  hosts: string[];
  capped: boolean;
}

export function getPreset(id: string): PresetData {
  if (id === "blockAll") {
    return { disallow: "/", allow: "" };
  }
  if (id === "wordpress") {
    return {
      disallow: "/wp-admin/\n/wp-login.php\n/?s=\n/search/",
      allow: "/wp-admin/admin-ajax.php",
    };
  }
  if (id === "shop") {
    return {
      disallow: "/cart/\n/checkout/\n/account/\n/*?add-to-cart=\n/*?orderby=",
      allow: "",
    };
  }
  if (id === "app") {
    return {
      disallow: "/admin/\n/login/\n/dashboard/\n/tmp/\n/*.json$",
      allow: "",
    };
  }
  return { disallow: "", allow: "" };
}

export function defaultSettings(): Settings {
  return {
    agent: "*",
    disallow: "",
    allow: "",
    delay: "",
    sitemaps: "",
    blockAi: false,
    base: "",
    freq: "",
    priority: "",
    lastmodMode: "none",
    lastmodDate: "",
    keepQuery: true,
  };
}

export function exampleBuilder(): Partial<Settings> {
  const preset = getPreset("wordpress");
  return {
    agent: "*",
    disallow: preset.disallow,
    allow: preset.allow,
    delay: "",
    sitemaps: "https://example.com/sitemap.xml",
    blockAi: false,
  };
}

export function cleanLine(value: string, max: number): string {
  return value.replace(/[\r\n\t]+/g, " ").trim().slice(0, max);
}

export function pathFromAny(raw: string): string {
  const text = raw.trim();
  if (/^https?:\/\//i.test(text)) {
    try {
      const u = new URL(text);
      return u.pathname + u.search;
    } catch {
      return "";
    }
  }
  return text;
}

export function cleanPath(raw: string): string {
  const compact = pathFromAny(raw).replace(/\s+/g, "");
  if (compact === "") {
    return "";
  }
  if (compact.startsWith("/")) {
    return compact.slice(0, 200);
  }
  if (compact.startsWith("*")) {
    return compact.slice(0, 200);
  }
  return "/" + compact.slice(0, 199);
}

export function parsePaths(text: string, max: number): string[] {
  const out = [] as string[];
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (line.trim().startsWith("#")) {
      continue;
    }
    const p = cleanPath(line);
    if (p === "") {
      continue;
    }
    if (out.includes(p)) {
      continue;
    }
    out.push(p);
    if (out.length >= max) {
      break;
    }
  }
  return out;
}

export function isAbsoluteUrl(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) {
    return false;
  }
  try {
    const u = new URL(value);
    return ["http:", "https:"].includes(u.protocol);
  } catch {
    return false;
  }
}

export function splitSitemapLines(text: string): UrlLines {
  const good = [] as string[];
  const bad = [] as string[];
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const t = line.trim();
    if (t === "") {
      continue;
    }
    if (t.startsWith("#")) {
      continue;
    }
    if (isAbsoluteUrl(t)) {
      if (!good.includes(t) && good.length < MAX_SITEMAP_LINES) {
        good.push(t);
      }
    } else {
      bad.push(t);
    }
  }
  return { good, bad };
}

export function buildRobots(s: Settings): string {
  const agentRaw = cleanLine(s.agent, 80);
  const agent = agentRaw === "" ? "*" : agentRaw;
  const disallow = parsePaths(s.disallow, MAX_RULE_LINES);
  const allow = parsePaths(s.allow, MAX_RULE_LINES);
  const lines = ["User-agent: " + agent];
  if (disallow.length === 0) {
    lines.push("Disallow:");
  } else {
    for (const p of disallow) {
      lines.push("Disallow: " + p);
    }
  }
  for (const p of allow) {
    lines.push("Allow: " + p);
  }
  const delayText = s.delay.trim();
  const delay = Number(delayText);
  if (delayText !== "" && delay > 0) {
    lines.push("Crawl-delay: " + String(Math.min(Math.max(Math.round(delay), 1), 3600)));
  }
  if (s.blockAi) {
    for (const bot of AI_BOTS) {
      lines.push("");
      lines.push("User-agent: " + bot);
      lines.push("Disallow: /");
    }
  }
  const maps = splitSitemapLines(s.sitemaps).good;
  if (maps.length > 0) {
    lines.push("");
    for (const u of maps) {
      lines.push("Sitemap: " + u);
    }
  }
  return lines.join("\n") + "\n";
}

export function checkBuilder(s: Settings): Problem[] {
  const out = [] as Problem[];
  const disallow = parsePaths(s.disallow, MAX_RULE_LINES);
  if (disallow.includes("/")) {
    out.push({ id: "blocksAll", level: "bad" });
  }
  const assetHit = disallow.some((p) => {
    const endHit = ASSET_ENDS.some((e) => p.endsWith(e));
    const dirHit = ASSET_DIRS.some((d) => p.includes(d));
    return endHit ? true : dirHit;
  });
  if (assetHit) {
    out.push({ id: "blocksAssets", level: "warn" });
  }
  const maps = splitSitemapLines(s.sitemaps);
  if (maps.bad.length > 0) {
    out.push({ id: "badSitemap", level: "warn" });
  }
  if (maps.good.length === 0) {
    out.push({ id: "noSitemap", level: "info" });
  }
  const delayText = s.delay.trim();
  if (delayText !== "") {
    if (Number(delayText) > 0) {
      out.push({ id: "delayNote", level: "info" });
    } else {
      out.push({ id: "badDelay", level: "warn" });
    }
  }
  const agentRaw = cleanLine(s.agent, 80);
  if (agentRaw !== "" && agentRaw !== "*") {
    out.push({ id: "agentSpecific", level: "info" });
  }
  return out;
}

export function exampleRobots(): string {
  return buildRobots({ ...defaultSettings(), ...exampleBuilder() });
}

export function parseRobots(text: string): Parsed {
  const groups = [] as Group[];
  const sitemaps = [] as string[];
  let ignored = 0;
  let ruleCount = 0;
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  for (const raw of lines) {
    const hash = raw.indexOf("#");
    const body = (hash >= 0 ? raw.slice(0, hash) : raw).trim();
    if (body === "") {
      continue;
    }
    const colon = body.indexOf(":");
    if (colon < 0) {
      ignored += 1;
      continue;
    }
    const field = body.slice(0, colon).trim().toLowerCase();
    const value = body.slice(colon + 1).trim();
    const last = groups[groups.length - 1];
    if (field === "user-agent") {
      if (value === "") {
        ignored += 1;
        continue;
      }
      if (last !== undefined && !last.started) {
        last.agents.push(value.toLowerCase());
      } else {
        groups.push({ agents: [value.toLowerCase()], rules: [], delay: "", started: false });
      }
    } else if (["allow", "disallow"].includes(field)) {
      if (last === undefined) {
        ignored += 1;
        continue;
      }
      last.started = true;
      if (value !== "") {
        last.rules.push({ allow: field === "allow", path: value });
        ruleCount += 1;
      }
    } else if (field === "crawl-delay") {
      if (last === undefined) {
        ignored += 1;
        continue;
      }
      last.started = true;
      last.delay = value;
    } else if (field === "sitemap") {
      if (value !== "") {
        sitemaps.push(value);
      }
    } else {
      ignored += 1;
    }
  }
  return { groups, sitemaps, ruleCount, ignored };
}

export function pickGroups(parsed: Parsed, agentName: string): Picked {
  const name = agentName.trim().toLowerCase();
  let best = "";
  for (const g of parsed.groups) {
    for (const token of g.agents) {
      if (token !== "*" && token !== "" && name.includes(token) && token.length > best.length) {
        best = token;
      }
    }
  }
  const wanted = best === "" ? "*" : best;
  const groups = parsed.groups.filter((g) => g.agents.includes(wanted));
  return { token: wanted, groups };
}

export function matchLength(rule: string, path: string): number {
  let pattern = rule;
  let mustEnd = false;
  if (pattern.endsWith("$")) {
    mustEnd = true;
    pattern = pattern.slice(0, -1);
  }
  const parts = pattern.split("*");
  let pos = 0;
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i] ?? "";
    if (i === 0) {
      if (!path.startsWith(part)) {
        return -1;
      }
      pos = part.length;
    } else if (i === parts.length - 1 && mustEnd) {
      if (!path.endsWith(part)) {
        return -1;
      }
      if (path.length - part.length < pos) {
        return -1;
      }
      pos = path.length;
    } else {
      const found = path.indexOf(part, pos);
      if (found < 0) {
        return -1;
      }
      pos = found + part.length;
    }
  }
  if (mustEnd && parts.length === 1 && path.length !== pos) {
    return -1;
  }
  return rule.length;
}

export function normalisePath(raw: string): string {
  const base = pathFromAny(raw);
  const hash = base.indexOf("#");
  const clean = (hash >= 0 ? base.slice(0, hash) : base).trim();
  if (clean === "") {
    return "/";
  }
  return clean.startsWith("/") ? clean : "/" + clean;
}

export function testPath(picked: Picked, rawPath: string): Verdict {
  const path = normalisePath(rawPath);
  if (path === "/robots.txt") {
    return { allowed: true, rule: "", kind: "none" };
  }
  let bestLen = -1;
  let bestRule = "";
  let bestAllow = true;
  for (const g of picked.groups) {
    for (const r of g.rules) {
      const len = matchLength(r.path, path);
      if (len < 0) {
        continue;
      }
      const better = len > bestLen ? true : len === bestLen && r.allow && !bestAllow;
      if (better) {
        bestLen = len;
        bestRule = r.path;
        bestAllow = r.allow;
      }
    }
  }
  if (bestLen < 0) {
    return { allowed: true, rule: "", kind: "none" };
  }
  return {
    allowed: bestAllow,
    rule: (bestAllow ? "Allow: " : "Disallow: ") + bestRule,
    kind: bestAllow ? "allow" : "disallow",
  };
}

export function splitTestPaths(text: string): string[] {
  const out = [] as string[];
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const t = line.trim();
    if (t === "") {
      continue;
    }
    if (t.startsWith("#")) {
      continue;
    }
    out.push(t.slice(0, 500));
    if (out.length >= MAX_TEST_PATHS) {
      break;
    }
  }
  return out;
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function todayString(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return String(d.getFullYear()) + "-" + m + "-" + day;
}

export function lastmodValue(mode: string, date: string, today: string): string {
  if (mode === "today") {
    return today;
  }
  if (mode === "date") {
    return isRealDate(date) ? date : "";
  }
  return "";
}

export function baseOriginOf(base: string): string {
  const t = base.trim();
  if (t === "") {
    return "";
  }
  const candidate = /^https?:\/\//i.test(t) ? t : "https://" + t;
  try {
    const u = new URL(candidate);
    return u.origin;
  } catch {
    return "";
  }
}

export function normaliseUrl(line: string, origin: string, keepQuery: boolean): string {
  const text = line.trim();
  if (text === "") {
    return "";
  }
  let candidate = text;
  if (text.startsWith("/")) {
    if (origin === "") {
      return "";
    }
    candidate = origin + text;
  } else if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) {
    candidate = "https://" + text;
  }
  try {
    const u = new URL(candidate);
    if (!["http:", "https:"].includes(u.protocol)) {
      return "";
    }
    u.hash = "";
    if (!keepQuery) {
      u.search = "";
    }
    return u.toString();
  } catch {
    return "";
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildSitemap(text: string, opts: SitemapOptions): SitemapResult {
  const input = text.slice(0, MAX_URL_INPUT);
  const lines = input.split(/\r?\n/);
  const origin = baseOriginOf(opts.base);
  const urls = [] as string[];
  const skippedExamples = [] as string[];
  const seen = new Set<string>();
  let skippedCount = 0;
  let duplicates = 0;
  let capped = false;
  for (const line of lines) {
    const t = line.trim();
    if (t === "") {
      continue;
    }
    if (t.startsWith("#")) {
      continue;
    }
    const u = normaliseUrl(t, origin, opts.keepQuery);
    if (u === "" || u.length > MAX_URL_LENGTH) {
      skippedCount += 1;
      if (skippedExamples.length < 5) {
        skippedExamples.push(t.slice(0, 120));
      }
      continue;
    }
    if (seen.has(u)) {
      duplicates += 1;
      continue;
    }
    if (urls.length >= MAX_URLS) {
      capped = true;
      break;
    }
    seen.add(u);
    urls.push(u);
  }
  const hosts = [] as string[];
  for (const u of urls) {
    const h = hostOf(u);
    if (h !== "" && !hosts.includes(h)) {
      hosts.push(h);
    }
  }
  if (urls.length === 0) {
    return { xml: "", txt: "", urls, skippedCount, skippedExamples, duplicates, hosts, capped };
  }
  const freq = FREQ_IDS.includes(opts.freq) ? opts.freq : "";
  const priority = PRIORITY_IDS.includes(opts.priority) ? opts.priority : "";
  const parts = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
  for (const u of urls) {
    parts.push("  <url>");
    parts.push("    <loc>" + escapeXml(u) + "</loc>");
    if (opts.lastmod !== "") {
      parts.push("    <lastmod>" + opts.lastmod + "</lastmod>");
    }
    if (freq !== "") {
      parts.push("    <changefreq>" + freq + "</changefreq>");
    }
    if (priority !== "") {
      parts.push("    <priority>" + priority + "</priority>");
    }
    parts.push("  </url>");
  }
  parts.push("</urlset>");
  return {
    xml: parts.join("\n") + "\n",
    txt: urls.join("\n") + "\n",
    urls,
    skippedCount,
    skippedExamples,
    duplicates,
    hosts,
    capped,
  };
}

export function sitemapLineFor(base: string, urls: string[]): string {
  let origin = baseOriginOf(base);
  if (origin === "") {
    const first = urls[0];
    if (first !== undefined) {
      try {
        origin = new URL(first).origin;
      } catch {
        origin = "";
      }
    }
  }
  return origin === "" ? "" : origin + "/sitemap.xml";
}

export function addLine(existing: string, line: string): string {
  const lines = existing
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== "");
  if (!lines.includes(line)) {
    lines.push(line);
  }
  return lines.join("\n");
}

export function pickSettings(raw: unknown): Settings {
  const base = defaultSettings();
  if (typeof raw !== "object") {
    return base;
  }
  if (raw === null) {
    return base;
  }
  const o = raw as { [key: string]: unknown };
  const text = (key: string, fallback: string, max: number): string => {
    const v = o[key];
    return typeof v === "string" ? v.slice(0, max) : fallback;
  };
  const flag = (key: string, fallback: boolean): boolean => {
    const v = o[key];
    return typeof v === "boolean" ? v : fallback;
  };
  const freq = text("freq", "", 12);
  const priority = text("priority", "", 4);
  const mode = text("lastmodMode", "none", 8);
  return {
    agent: text("agent", base.agent, 80),
    disallow: text("disallow", base.disallow, MAX_BOX),
    allow: text("allow", base.allow, MAX_BOX),
    delay: text("delay", base.delay, 8),
    sitemaps: text("sitemaps", base.sitemaps, MAX_BOX),
    blockAi: flag("blockAi", base.blockAi),
    base: text("base", base.base, 200),
    freq: FREQ_IDS.includes(freq) ? freq : "",
    priority: PRIORITY_IDS.includes(priority) ? priority : "",
    lastmodMode: LASTMOD_IDS.includes(mode) ? mode : "none",
    lastmodDate: text("lastmodDate", "", 10),
    keepQuery: flag("keepQuery", base.keepQuery),
  };
}

export function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) {
      return defaultSettings();
    }
    return pickSettings(JSON.parse(raw));
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    return;
  }
}
