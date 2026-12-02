export const SETTINGS_KEY = "tgp-utm-settings";
export const MAX_ROWS = 500;
export const MAX_CHARS = 200000;

const SLASHES = "/" + "/";
const HTTPS = "https:" + SLASHES;

const COMMON_MEDIUMS = [
  "cpc",
  "ppc",
  "paid",
  "paid_social",
  "paidsocial",
  "email",
  "social",
  "organic",
  "referral",
  "affiliate",
  "display",
  "video",
  "sms",
  "push",
  "banner",
  "qr",
  "print",
  "podcast",
  "cpm",
  "influencer",
];

export type Channel = { source: string; medium: string };
export type Params = { campaign: string; term: string; content: string; id: string };
export type Options = { lowercase: boolean; spaces: string };
export type LinkRow = {
  input: string;
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
  id: string;
  link: string;
  error: string;
  warnings: string[];
};
export type BuildResult = { rows: LinkRow[]; error: string };
type Pair = { key: string; value: string };

export const CHANNEL_PRESETS: { label: string; source: string; medium: string }[] = [
  { label: "Facebook", source: "facebook", medium: "social" },
  { label: "Instagram", source: "instagram", medium: "social" },
  { label: "LinkedIn", source: "linkedin", medium: "social" },
  { label: "X (Twitter)", source: "twitter", medium: "social" },
  { label: "TikTok", source: "tiktok", medium: "social" },
  { label: "WhatsApp", source: "whatsapp", medium: "social" },
  { label: "YouTube", source: "youtube", medium: "video" },
  { label: "Newsletter", source: "newsletter", medium: "email" },
  { label: "Google Ads", source: "google", medium: "cpc" },
  { label: "Meta Ads", source: "facebook", medium: "paid_social" },
];

export const EXAMPLE_URLS = ["example.com/pricing", "example.com/blog/launch-post"].join("\n");

export const EXAMPLE_CHANNELS: Channel[] = [
  { source: "facebook", medium: "social" },
  { source: "newsletter", medium: "email" },
];

export function cleanValue(raw: string, options: Options): string {
  let v = raw.trim().replace(/\s+/g, " ");
  if (options.lowercase) {
    v = v.toLowerCase();
  }
  if (options.spaces === "underscore") {
    v = v.replace(/ /g, "_");
  } else if (options.spaces === "dash") {
    v = v.replace(/ /g, "-");
  }
  return v;
}

export function normalizeBase(input: string): string {
  const v = input.trim();
  if (v === "") {
    return "";
  }
  if (v.startsWith(SLASHES)) {
    return "https:" + v;
  }
  if (v.includes(":" + SLASHES)) {
    return v;
  }
  return HTTPS + v;
}

function safeUrl(base: string): URL[] {
  try {
    return [new URL(base)];
  } catch {
    return [];
  }
}

export function splitLines(text: string): string[] {
  const out: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (t !== "" && !out.includes(t)) {
      out.push(t);
    }
  }
  return out;
}

export function buildLink(
  input: string,
  channel: Channel,
  params: Params,
  options: Options,
): LinkRow {
  const row: LinkRow = {
    input,
    source: cleanValue(channel.source, options),
    medium: cleanValue(channel.medium, options),
    campaign: cleanValue(params.campaign, options),
    term: cleanValue(params.term, options),
    content: cleanValue(params.content, options),
    id: cleanValue(params.id, options),
    link: "",
    error: "",
    warnings: [],
  };

  if (row.source === "") {
    row.error = "utm_source is required (for example: facebook or newsletter).";
    return row;
  }
  if (row.medium === "") {
    row.error = "utm_medium is required (for example: social, email or cpc).";
    return row;
  }
  if (row.campaign === "") {
    row.error = "utm_campaign is required (for example: spring_sale).";
    return row;
  }

  const found = safeUrl(normalizeBase(input));
  if (found.length === 0) {
    row.error = "This does not look like a valid web address.";
    return row;
  }
  const u = found[0] as URL;
  if (!["http:", "https:"].includes(u.protocol)) {
    row.error = "Only http and https addresses can be tagged.";
    return row;
  }

  const wanted: Pair[] = [
    { key: "utm_source", value: row.source },
    { key: "utm_medium", value: row.medium },
    { key: "utm_campaign", value: row.campaign },
    { key: "utm_id", value: row.id },
    { key: "utm_term", value: row.term },
    { key: "utm_content", value: row.content },
  ].filter((p) => p.value !== "");

  const names = wanted.map((p) => p.key);
  const kept: Pair[] = [];
  const replaced: string[] = [];
  u.searchParams.forEach((value, key) => {
    if (names.includes(key)) {
      replaced.push(key);
    } else {
      kept.push({ key, value });
    }
  });

  const query = kept
    .concat(wanted)
    .map((p) => encodeURIComponent(p.key) + "=" + encodeURIComponent(p.value))
    .join("&");

  row.link = u.origin + u.pathname + (query === "" ? "" : "?" + query) + u.hash;

  const values = [row.source, row.medium, row.campaign, row.term, row.content, row.id];
  const joined = values.join(" ");
  if (!options.lowercase && joined !== joined.toLowerCase()) {
    row.warnings.push(
      "Capital letters found. Most reports are case-sensitive, so Facebook and facebook become two separate rows.",
    );
  }
  if (options.spaces === "keep" && values.some((v) => v.includes(" "))) {
    row.warnings.push(
      "Spaces become %20 in the link. Underscores or dashes are easier to read in reports.",
    );
  }
  if (!COMMON_MEDIUMS.includes(row.medium.toLowerCase())) {
    row.warnings.push(
      "The medium \"" +
        row.medium +
        "\" is not a common value, so it may not match a default channel group in GA4.",
    );
  }
  if (u.protocol === "http:") {
    row.warnings.push("This link uses http. Use https if the site supports it.");
  }
  if (!u.hostname.includes(".") && u.hostname !== "localhost") {
    row.warnings.push("The domain has no dot in it. Check the address for typos.");
  }
  if (row.link.length > 2000) {
    row.warnings.push("This link is longer than 2000 characters. Some apps may cut it off.");
  }
  if (replaced.length > 0) {
    row.warnings.push(
      "Replaced existing " + Array.from(new Set(replaced)).join(", ") + " in the original address.",
    );
  }
  return row;
}

export function buildAll(
  urlsText: string,
  channels: Channel[],
  params: Params,
  options: Options,
): BuildResult {
  const urls = splitLines(urlsText);
  const active = channels.filter((c) => (c.source + c.medium).trim() !== "");
  if (urls.length === 0 || active.length === 0) {
    return { rows: [], error: "" };
  }
  const total = urls.length * active.length;
  if (total > MAX_ROWS) {
    return {
      rows: [],
      error:
        "Too many links (" +
        total +
        "). The limit is " +
        MAX_ROWS +
        " per run. Remove some pages or channels.",
    };
  }
  const rows: LinkRow[] = [];
  for (const url of urls) {
    for (const channel of active) {
      rows.push(buildLink(url, channel, params, options));
    }
  }
  return { rows, error: "" };
}

function validOnly(rows: LinkRow[]): LinkRow[] {
  return rows.filter((r) => r.error === "");
}

function tsvCell(value: string): string {
  return value.replace(/[\t\r\n]+/g, " ");
}

function csvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? "'" + value : value;
  return /[",\r\n]/.test(safe) ? '"' + safe.replace(/"/g, '""') + '"' : safe;
}

const HEADER = [
  "Original URL",
  "Source",
  "Medium",
  "Campaign",
  "Term",
  "Content",
  "ID",
  "Tagged URL",
];

function rowCells(r: LinkRow): string[] {
  return [r.input, r.source, r.medium, r.campaign, r.term, r.content, r.id, r.link];
}

function rowLabel(r: LinkRow): string {
  return r.input + " (" + r.source + " / " + r.medium + ")";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function toPlainText(rows: LinkRow[]): string {
  return validOnly(rows)
    .map((r) => r.link)
    .join("\n");
}

export function toTsv(rows: LinkRow[]): string {
  const lines = [HEADER.join("\t")];
  for (const r of validOnly(rows)) {
    lines.push(rowCells(r).map(tsvCell).join("\t"));
  }
  return lines.join("\n");
}

export function toCsv(rows: LinkRow[]): string {
  const lines = [HEADER.map(csvCell).join(",")];
  for (const r of validOnly(rows)) {
    lines.push(rowCells(r).map(csvCell).join(","));
  }
  return lines.join("\r\n");
}

export function toJson(rows: LinkRow[]): string {
  const list = validOnly(rows).map((r) => ({
    url: r.input,
    source: r.source,
    medium: r.medium,
    campaign: r.campaign,
    term: r.term,
    content: r.content,
    id: r.id,
    link: r.link,
  }));
  return JSON.stringify(list, null, 2);
}

export function toMarkdown(rows: LinkRow[]): string {
  return validOnly(rows)
    .map((r) => {
      const safe = r.link.replace(/\(/g, "%28").replace(/\)/g, "%29");
      return "- [" + rowLabel(r) + "](" + safe + ")";
    })
    .join("\n");
}

export function toHtml(rows: LinkRow[]): string {
  return validOnly(rows)
    .map((r) => '<a href="' + escapeHtml(r.link) + '">' + escapeHtml(rowLabel(r)) + "</a>")
    .join("\n");
}
