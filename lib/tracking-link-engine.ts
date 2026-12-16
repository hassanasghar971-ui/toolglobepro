/* lib/tracking-link-engine.ts - pure logic, no DOM, no user-facing strings */

export const MAX_CHARS = 200000;
export const MAX_LINKS = 2000;
export const MAX_URL = 4000;
export const MODE_KEYS: string[] = ["trackers", "all", "keep"];
export const VIEW_KEYS: string[] = ["text", "links"];

const TRACKER_NAMES: string[] = [
  "fbclid", "gclid", "gclsrc", "gad_source", "gad_campaignid", "srsltid",
  "dclid", "gbraid", "wbraid", "msclkid", "twclid", "ttclid",
  "li_fat_id", "lipi", "trk", "trkinfo", "igshid", "igsh", "mibextid",
  "mc_cid", "mc_eid", "yclid", "ref_src", "ref_url", "s_cid", "mkt_tok",
  "vero_id", "wickedid", "_ga", "_gl", "epik", "ncid", "cmpid", "spm",
  "scm", "rb_clickid", "s_kwcid", "ef_id", "fb_action_ids",
  "fb_action_types", "fb_source", "fb_ref", "_openstat", "hsctatracking",
];
const TRACKER_SET = new Set<string>(TRACKER_NAMES);
const TRACKER_PREFIXES: string[] = [
  "utm_", "pk_", "mtm_", "hsa_", "oly_", "_hs", "__hs", "_ga_", "_gac_",
];
const EXTRA_NAMES: string[] = [
  "si", "feature", "pp", "ref", "referrer", "share", "sharer",
  "qid", "sr", "crid", "sprefix", "dib", "dib_tag",
];
const EXTRA_PREFIXES: string[] = ["pf_rd_", "pd_rd_", "ref_"];

interface Wrap {
  host: string;
  path: string;
  param: string;
}

const WRAPS: Wrap[] = [
  { host: "l.facebook.com", path: "/l.php", param: "u" },
  { host: "lm.facebook.com", path: "/l.php", param: "u" },
  { host: "l.instagram.com", path: "/", param: "u" },
  { host: "youtube.com", path: "/redirect", param: "q" },
  { host: "linkedin.com", path: "/safety/go", param: "url" },
  { host: "steamcommunity.com", path: "/linkfilter/", param: "u" },
  { host: "steamcommunity.com", path: "/linkfilter/", param: "url" },
  { host: "out.reddit.com", path: "", param: "url" },
  { host: "duckduckgo.com", path: "/l/", param: "uddg" },
  { host: "t.umblr.com", path: "/redirect", param: "z" },
  { host: "slack-redir.net", path: "/link", param: "url" },
];

export interface Settings {
  mode: string;
  unwrap: boolean;
  extras: boolean;
  removeHash: boolean;
  custom: string;
  keep: string;
  view: string;
}

export interface Options {
  mode: string;
  unwrap: boolean;
  extras: boolean;
  removeHash: boolean;
  custom: string[];
  keep: string[];
}

export interface LinkResult {
  original: string;
  cleaned: string;
  removed: string[];
  unwrapped: boolean;
  hashRemoved: boolean;
  changed: boolean;
  ok: boolean;
  reason: string;
}

export interface Summary {
  found: number;
  changed: number;
  unchanged: number;
  invalid: number;
  removedTotal: number;
  unwrappedCount: number;
}

export interface Processed {
  text: string;
  results: LinkResult[];
  links: string[];
  summary: Summary;
  capped: boolean;
  tooLong: boolean;
}

export function defaultSettings(): Settings {
  return {
    mode: "trackers",
    unwrap: true,
    extras: false,
    removeHash: false,
    custom: "",
    keep: "",
    view: "text",
  };
}

export function exampleSettings(): Settings {
  const d = defaultSettings();
  d.extras = true;
  return d;
}

export function mergeSettings(raw: unknown): Settings {
  const base = defaultSettings();
  if (raw === null || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  const mode = r.mode;
  const view = r.view;
  const unwrap = r.unwrap;
  const extras = r.extras;
  const removeHash = r.removeHash;
  const custom = r.custom;
  const keep = r.keep;
  return {
    mode: typeof mode === "string" && MODE_KEYS.indexOf(mode) >= 0 ? mode : base.mode,
    view: typeof view === "string" && VIEW_KEYS.indexOf(view) >= 0 ? view : base.view,
    unwrap: typeof unwrap === "boolean" ? unwrap : base.unwrap,
    extras: typeof extras === "boolean" ? extras : base.extras,
    removeHash: typeof removeHash === "boolean" ? removeHash : base.removeHash,
    custom: typeof custom === "string" ? custom.slice(0, 500) : base.custom,
    keep: typeof keep === "string" ? keep.slice(0, 500) : base.keep,
  };
}

export function parseNames(s: string): string[] {
  const out: string[] = [];
  const parts = s.toLowerCase().split(/[\s,;]+/);
  for (const p of parts) {
    let n = p.trim();
    if (n.endsWith("=")) n = n.slice(0, -1);
    if (n.length > 0 && n.length <= 60 && out.indexOf(n) < 0) out.push(n);
    if (out.length >= 100) break;
  }
  return out;
}

function parseUrl(s: string) {
  try {
    return new URL(s);
  } catch {
    return null;
  }
}

function decodeSafe(s: string): string {
  try {
    return decodeURIComponent(s.replace(/\+/g, " "));
  } catch {
    return s;
  }
}

function nameOf(pair: string): string {
  const eq = pair.indexOf("=");
  const raw = eq >= 0 ? pair.slice(0, eq) : pair;
  return decodeSafe(raw).toLowerCase();
}

function matchesList(name: string, list: string[]): boolean {
  for (const item of list) {
    if (item.endsWith("*")) {
      const pre = item.slice(0, -1);
      if (pre.length > 0 && name.startsWith(pre)) return true;
    } else if (name === item) {
      return true;
    }
  }
  return false;
}

function isTrackerName(name: string, extras: boolean, custom: string[]): boolean {
  if (TRACKER_SET.has(name)) return true;
  for (const p of TRACKER_PREFIXES) {
    if (name.startsWith(p)) return true;
  }
  if (extras) {
    if (EXTRA_NAMES.indexOf(name) >= 0) return true;
    for (const p of EXTRA_PREFIXES) {
      if (name.startsWith(p)) return true;
    }
  }
  return matchesList(name, custom);
}

function unwrapOnce(url: string): string {
  const u = parseUrl(url);
  if (u === null) return "";
  let host = u.hostname.toLowerCase();
  if (host.startsWith("www.")) host = host.slice(4);
  else if (host.startsWith("m.")) host = host.slice(2);
  const path = u.pathname;
  const isGoogle = host.startsWith("google.");
  if (isGoogle && path.startsWith("/amp/s/")) {
    const rest = path.slice(7);
    if (rest.length > 0) return "https://" + rest + u.search + u.hash;
  }
  const params: string[] = [];
  if (isGoogle && path === "/url") {
    params.push("q");
    params.push("url");
  }
  for (const w of WRAPS) {
    if (host === w.host && (w.path === "" ? true : path === w.path)) {
      params.push(w.param);
    }
  }
  for (const p of params) {
    const v = u.searchParams.get(p) ?? "";
    if (/^https?:\/\//i.test(v) && v.length <= MAX_URL) return v;
  }
  return "";
}

export function cleanOne(original: string, o: Options): LinkResult {
  const res: LinkResult = {
    original,
    cleaned: original,
    removed: [],
    unwrapped: false,
    hashRemoved: false,
    changed: false,
    ok: false,
    reason: "bad",
  };
  if (original.length > MAX_URL) {
    res.reason = "long";
    return res;
  }
  const first = parseUrl(original);
  if (first === null) return res;
  if (first.protocol !== "http:" && first.protocol !== "https:") return res;

  let current = original;
  if (o.unwrap) {
    for (let i = 0; i < 3; i++) {
      const next = unwrapOnce(current);
      if (next === "") break;
      current = next;
      res.unwrapped = true;
    }
  }

  const hashAt = current.indexOf("#");
  let hash = hashAt >= 0 ? current.slice(hashAt) : "";
  const noHash = hashAt >= 0 ? current.slice(0, hashAt) : current;
  const qAt = noHash.indexOf("?");
  const base = qAt >= 0 ? noHash.slice(0, qAt) : noHash;
  const query = qAt >= 0 ? noHash.slice(qAt + 1) : "";

  const kept: string[] = [];
  const parts = query.split("&");
  for (const part of parts) {
    if (part === "") continue;
    const name = nameOf(part);
    let drop = false;
    if (o.mode === "all") drop = true;
    else if (o.mode === "keep") drop = !matchesList(name, o.keep);
    else drop = isTrackerName(name, o.extras, o.custom);
    if (drop) {
      if (res.removed.indexOf(name) < 0) res.removed.push(name);
    } else {
      kept.push(part);
    }
  }

  if (o.removeHash && hash !== "") {
    hash = "";
    res.hashRemoved = true;
  }

  res.ok = true;
  res.reason = "";
  if (res.removed.length === 0 && !res.unwrapped && !res.hashRemoved) {
    res.cleaned = original;
    return res;
  }
  res.cleaned = base + (kept.length > 0 ? "?" + kept.join("&") : "") + hash;
  res.changed = res.cleaned !== original;
  return res;
}

const TAIL_CHARS = ".,;:!?'\"]}";

function trimTail(raw: string) {
  let core = raw;
  let tail = "";
  while (core.length > 0) {
    const ch = core.charAt(core.length - 1);
    const drop = TAIL_CHARS.indexOf(ch) >= 0 ? true : ch === ")" && core.indexOf("(") < 0;
    if (!drop) break;
    tail = ch + tail;
    core = core.slice(0, -1);
  }
  return { core, tail };
}

export function emptyProcessed(): Processed {
  return {
    text: "",
    results: [],
    links: [],
    summary: { found: 0, changed: 0, unchanged: 0, invalid: 0, removedTotal: 0, unwrappedCount: 0 },
    capped: false,
    tooLong: false,
  };
}

export function processText(input: string, o: Options): Processed {
  const tooLong = input.length > MAX_CHARS;
  const text = tooLong ? input.slice(0, MAX_CHARS) : input;
  const re = /https?:\/\/[^\s<>"']+/gi;
  const results: LinkResult[] = [];
  const links: string[] = [];
  const seen = new Set<string>();
  let out = "";
  let last = 0;
  let capped = false;
  let m = re.exec(text);
  while (m !== null) {
    if (results.length >= MAX_LINKS) {
      capped = true;
      break;
    }
    const t = trimTail(m[0]);
    const r = cleanOne(t.core, o);
    results.push(r);
    out += text.slice(last, m.index) + r.cleaned + t.tail;
    last = m.index + m[0].length;
    if (r.ok && !seen.has(r.cleaned)) {
      seen.add(r.cleaned);
      links.push(r.cleaned);
    }
    m = re.exec(text);
  }
  out += text.slice(last);

  const summary: Summary = {
    found: results.length,
    changed: 0,
    unchanged: 0,
    invalid: 0,
    removedTotal: 0,
    unwrappedCount: 0,
  };
  for (const r of results) {
    if (!r.ok) summary.invalid += 1;
    else if (r.changed) summary.changed += 1;
    else summary.unchanged += 1;
    summary.removedTotal += r.removed.length;
    if (r.unwrapped) summary.unwrappedCount += 1;
  }
  return { text: out, results, links, summary, capped, tooLong };
}

export function csvCell(v: string): string {
  let s = v;
  const c = s.charAt(0);
  if (c === "=" || c === "+" || c === "-" || c === "@") s = "'" + s;
  if (s.indexOf(",") >= 0 || s.indexOf("\"") >= 0 || s.indexOf("\n") >= 0 || s.indexOf("\r") >= 0) {
    return "\"" + s.replace(/"/g, "\"\"") + "\"";
  }
  return s;
}

export function toCsv(results: LinkResult[], head: string[], yes: string, no: string): string {
  const lines: string[] = [head.map(csvCell).join(",")];
  for (const r of results) {
    lines.push(
      [
        csvCell(r.original),
        csvCell(r.ok ? r.cleaned : ""),
        csvCell(r.removed.join(" ")),
        csvCell(r.unwrapped ? yes : no),
      ].join(",")
    );
  }
  return lines.join("\r\n");
}
