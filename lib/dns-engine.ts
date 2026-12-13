export interface DnsAnswer {
  name: string;
  type: number;
  ttl: number;
  data: string;
}

export interface DnsResult {
  ok: boolean;
  status: number;
  answers: DnsAnswer[];
  authenticated: boolean;
  server: string;
  error: string;
}

export interface Finding {
  id: string;
  level: string;
  values: string[];
}

export interface TypeGroup {
  type: string;
  result: DnsResult;
}

export interface MailReport {
  domain: string;
  selector: string;
  findings: Finding[];
  spf: string;
  dmarc: string;
  mx: string[];
  dkim: string[];
}

export interface Counts {
  pass: number;
  warn: number;
  fail: number;
}

export interface DnsSettings {
  server: string;
  tab: string;
  type: string;
  recent: string[];
}

export const ALL_ID = "ALL";
export const TYPE_IDS: string[] = ["A", "AAAA", "CNAME", "MX", "NS", "TXT", "SOA", "CAA"];
export const TAB_IDS: string[] = ["lookup", "mail", "reverse"];
export const SERVER_IDS: string[] = ["google", "cloudflare"];
export const COMMON_SELECTORS: string[] = [
  "default",
  "google",
  "selector1",
  "selector2",
  "k1",
  "k2",
  "s1",
  "s2",
  "mail",
  "dkim",
];
export const MAX_RECENT = 8;
export const SETTINGS_KEY = "tgp-dns-settings";

const TIMEOUT_MS = 8000;
const QUOTE = String.fromCharCode(34);
const SLASH = String.fromCharCode(92);

const TYPE_NUMBERS: { [key: string]: number } = {
  A: 1,
  NS: 2,
  CNAME: 5,
  SOA: 6,
  PTR: 12,
  MX: 15,
  TXT: 16,
  AAAA: 28,
  CAA: 257,
};

export function clean(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function objOf(v: unknown): { [key: string]: unknown } {
  return typeof v === "object" && v !== null ? (v as { [key: string]: unknown }) : {};
}

function stripDot(s: string): string {
  return s.endsWith(".") ? s.slice(0, -1) : s;
}

export function typeName(n: number): string {
  const hit = Object.keys(TYPE_NUMBERS).find((k) => TYPE_NUMBERS[k] === n);
  return hit ?? "TYPE" + n;
}

function isLabel(l: string): boolean {
  return /^[a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9_])?$/.test(l);
}

export function cleanDomain(input: string): string {
  let s = clean(input).toLowerCase();
  const proto = s.indexOf("://");
  if (proto >= 0) {
    s = s.slice(proto + 3);
  }
  const cuts = ["/", "?", "#"].map((c) => s.indexOf(c)).filter((i) => i >= 0);
  if (cuts.length > 0) {
    s = s.slice(0, Math.min(...cuts));
  }
  const at = s.lastIndexOf("@");
  if (at >= 0) {
    s = s.slice(at + 1);
  }
  const colon = s.indexOf(":");
  if (colon >= 0) {
    s = s.slice(0, colon);
  }
  while (s.startsWith(".")) {
    s = s.slice(1);
  }
  while (s.endsWith(".")) {
    s = s.slice(0, -1);
  }
  const nonAscii = s.split("").some((ch) => ch.charCodeAt(0) > 127);
  if (nonAscii) {
    try {
      s = new URL("http://" + s).hostname;
    } catch {
      return "";
    }
  }
  return s;
}

export function isValidDomain(d: string): boolean {
  if (d.length < 3 || d.length > 253) {
    return false;
  }
  const labels = d.split(".");
  if (labels.length < 2) {
    return false;
  }
  const last = labels[labels.length - 1] ?? "";
  if (/^\d+$/.test(last)) {
    return false;
  }
  return labels.every((l) => isLabel(l));
}

export function cleanSelector(input: string): string {
  let s = clean(input).toLowerCase();
  const k = s.indexOf("._domainkey");
  if (k >= 0) {
    s = s.slice(0, k);
  }
  if (s.length === 0 || s.length > 100) {
    return "";
  }
  return s.split(".").every((l) => isLabel(l)) ? s : "";
}

export function parseIpv4(input: string): number[] {
  const parts = clean(input).split(".");
  if (parts.length !== 4) {
    return [];
  }
  const nums = parts.map((x) => (/^\d{1,3}$/.test(x) ? Number(x) : -1));
  return nums.every((n) => n >= 0 && n <= 255) ? nums : [];
}

export function reverseName(nums: number[]): string {
  return nums.slice().reverse().join(".") + ".in-addr.arpa";
}

export function unquoteTxt(data: string): string {
  if (!data.includes(QUOTE)) {
    return data;
  }
  const out: string[] = [];
  let inside = false;
  let i = 0;
  while (i < data.length) {
    const ch = data.charAt(i);
    if (inside) {
      if (ch === SLASH && i + 1 < data.length) {
        out.push(data.charAt(i + 1));
        i += 2;
        continue;
      }
      if (ch === QUOTE) {
        inside = false;
        i += 1;
        continue;
      }
      out.push(ch);
      i += 1;
      continue;
    }
    if (ch === QUOTE) {
      inside = true;
    }
    i += 1;
  }
  return out.join("");
}

export function nameOf(a: DnsAnswer): string {
  return stripDot(a.name.toLowerCase());
}

export function displayData(a: DnsAnswer): string {
  if (a.type === 16) {
    return unquoteTxt(a.data);
  }
  if (a.type === 15) {
    const parts = clean(a.data).split(" ");
    const host = stripDot(parts[1] ?? "");
    return (parts[0] ?? "") + " " + (host.length > 0 ? host : ".");
  }
  if ([2, 5, 12].includes(a.type)) {
    return stripDot(a.data);
  }
  return a.data;
}

export function formatTtl(sec: number): string {
  if (sec < 60) {
    return sec + " s";
  }
  if (sec < 3600) {
    return Math.round(sec / 60) + " min";
  }
  if (sec < 86400) {
    return Math.round(sec / 3600) + " h";
  }
  return Math.round(sec / 86400) + " d";
}

function mxPriority(a: DnsAnswer): number {
  if (a.type !== 15) {
    return 0;
  }
  const n = Number(clean(a.data).split(" ")[0] ?? "");
  return Number.isNaN(n) ? 0 : n;
}

export function sortMx(list: DnsAnswer[]): DnsAnswer[] {
  return list.slice().sort((x, y) => mxPriority(x) - mxPriority(y));
}

export function visibleAnswers(type: string, r: DnsResult, single: boolean): DnsAnswer[] {
  const list = single ? r.answers : r.answers.filter((a) => typeName(a.type) === type);
  return sortMx(list);
}

export function rowLine(a: DnsAnswer): string {
  return nameOf(a) + "  " + typeName(a.type) + "  " + formatTtl(a.ttl) + "  " + displayData(a);
}

export function statusKind(r: DnsResult, shown: number): string {
  if (!r.ok) {
    return "failed";
  }
  if (r.status === 3) {
    return "nxdomain";
  }
  if (r.status === 2) {
    return "servfail";
  }
  if (r.status === 5) {
    return "refused";
  }
  if (r.status !== 0) {
    return "other";
  }
  return shown > 0 ? "ok" : "nodata";
}

export function emptyResult(): DnsResult {
  return { ok: true, status: 0, answers: [], authenticated: false, server: "", error: "" };
}

export function emptyReport(): MailReport {
  return { domain: "", selector: "", findings: [], spf: "", dmarc: "", mx: [], dkim: [] };
}

function urlFor(server: string, name: string, type: string): string {
  const q = "name=" + encodeURIComponent(name) + "&type=" + encodeURIComponent(type);
  return server === "cloudflare"
    ? "https://cloudflare-dns.com/dns-query?" + q
    : "https://dns.google/resolve?" + q;
}

function parseAnswers(o: { [key: string]: unknown }): DnsAnswer[] {
  const list = Array.isArray(o.Answer) ? o.Answer : [];
  return list.map((x: unknown) => {
    const a = objOf(x);
    return {
      name: str(a.name),
      type: typeof a.type === "number" ? a.type : 0,
      ttl: typeof a.TTL === "number" ? a.TTL : 0,
      data: str(a.data),
    };
  });
}

export async function queryDns(name: string, type: string, preferred: string): Promise<DnsResult> {
  const order = preferred === "cloudflare" ? ["cloudflare", "google"] : ["google", "cloudflare"];
  let lastError = "network";
  for (const server of order) {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(urlFor(server, name, type), {
        headers: { accept: "application/dns-json" },
        signal: ctrl.signal,
      });
      if (!res.ok) {
        lastError = "http" + res.status;
        continue;
      }
      const json: unknown = await res.json();
      const o = objOf(json);
      return {
        ok: true,
        status: typeof o.Status === "number" ? o.Status : 2,
        answers: parseAnswers(o),
        authenticated: o.AD === true,
        server,
        error: "",
      };
    } catch {
      lastError = "network";
    } finally {
      window.clearTimeout(timer);
    }
  }
  return { ok: false, status: -1, answers: [], authenticated: false, server: "", error: lastError };
}

function parseTags(rec: string): { [key: string]: string } {
  const tags: { [key: string]: string } = {};
  rec.split(";").forEach((part) => {
    const c = clean(part);
    const eq = c.indexOf("=");
    if (eq > 0) {
      tags[c.slice(0, eq).trim().toLowerCase()] = c.slice(eq + 1).trim();
    }
  });
  return tags;
}

function isSpf(t: string): boolean {
  const s = clean(t).toLowerCase();
  return s === "v=spf1" ? true : s.startsWith("v=spf1 ");
}

function isDmarc(t: string): boolean {
  return clean(t).toLowerCase().split(" ").join("").startsWith("v=dmarc1");
}

export function dkimState(records: string[]): string {
  if (records.length === 0) {
    return "missing";
  }
  for (const rec of records) {
    const tags = parseTags(rec);
    const pk = tags.p;
    if (pk !== undefined) {
      return pk.replace(/\s+/g, "").length > 0 ? "ok" : "revoked";
    }
  }
  return "missing";
}

function f(id: string, level: string, values?: string[]): Finding {
  return { id, level, values: values ?? [] };
}

function termName(bare: string): string {
  let end = bare.length;
  [":", "/", "="].forEach((c) => {
    const i = bare.indexOf(c);
    if (i >= 0 && i < end) {
      end = i;
    }
  });
  return bare.slice(0, end);
}

function analyzeSpf(records: string[]): Finding[] {
  const out: Finding[] = [];
  if (records.length === 0) {
    out.push(f("spfNone", "fail"));
    return out;
  }
  if (records.length > 1) {
    out.push(f("spfMany", "fail", [String(records.length)]));
    return out;
  }
  const rec = clean(records[0] ?? "");
  const terms = rec
    .toLowerCase()
    .split(" ")
    .slice(1)
    .filter((t) => t.length > 0);
  let lookups = 0;
  let all = "";
  let redirect = "";
  let ptr = 0;
  for (const t of terms) {
    const first = t.charAt(0);
    const hasQual = "+-~?".includes(first);
    const qual = hasQual ? first : "+";
    const bare = hasQual ? t.slice(1) : t;
    const name = termName(bare);
    if (name === "all") {
      all = qual;
    } else if (name === "redirect") {
      lookups += 1;
      redirect = bare.slice(bare.indexOf("=") + 1);
    } else if (name === "ptr") {
      lookups += 1;
      ptr += 1;
    } else if (["include", "a", "mx", "exists"].includes(name)) {
      lookups += 1;
    }
  }
  if (all === "-") {
    out.push(f("spfStrict", "pass"));
  } else if (all === "~") {
    out.push(f("spfSoft", "pass"));
  } else if (all === "?") {
    out.push(f("spfNeutral", "warn"));
  } else if (all === "+") {
    out.push(f("spfOpen", "fail"));
  } else if (redirect.length > 0) {
    out.push(f("spfRedirect", "info", [redirect]));
  } else {
    out.push(f("spfNoAll", "warn"));
  }
  if (ptr > 0) {
    out.push(f("spfPtr", "warn"));
  }
  if (lookups > 10) {
    out.push(f("spfLookupsHigh", "fail", [String(lookups)]));
  } else {
    out.push(f("spfLookups", "info", [String(lookups)]));
  }
  return out;
}

function analyzeDmarc(records: string[]): Finding[] {
  const out: Finding[] = [];
  if (records.length === 0) {
    out.push(f("dmarcNone", "fail"));
    return out;
  }
  if (records.length > 1) {
    out.push(f("dmarcMany", "fail"));
    return out;
  }
  const tags = parseTags(records[0] ?? "");
  const policy = (tags.p ?? "").toLowerCase();
  if (policy === "reject") {
    out.push(f("dmarcReject", "pass"));
  } else if (policy === "quarantine") {
    out.push(f("dmarcQuarantine", "pass"));
  } else if (policy === "none") {
    out.push(f("dmarcMonitor", "warn"));
  } else {
    out.push(f("dmarcBadPolicy", "fail", [policy.length > 0 ? policy : "missing"]));
  }
  const rua = tags.rua ?? "";
  if (rua.length > 0) {
    out.push(f("dmarcRua", "info", [rua]));
  } else {
    out.push(f("dmarcNoRua", "info"));
  }
  const pct = tags.pct ?? "";
  if (pct.length > 0 && policy !== "none") {
    const n = Number(pct);
    if (!Number.isNaN(n) && n < 100) {
      out.push(f("dmarcPct", "warn", [String(n)]));
    }
  }
  return out;
}

function txtRecords(r: DnsResult): string[] {
  return r.answers.filter((a) => a.type === 16).map((a) => unquoteTxt(a.data));
}

export async function checkMail(domain: string, selector: string, server: string): Promise<MailReport> {
  const report = emptyReport();
  report.domain = domain;
  report.selector = selector;
  const selName = selector.length > 0 ? selector + "._domainkey." + domain : "";
  const [mx, txt, dmarc, dkim] = await Promise.all([
    queryDns(domain, "MX", server),
    queryDns(domain, "TXT", server),
    queryDns("_dmarc." + domain, "TXT", server),
    selName.length > 0 ? queryDns(selName, "TXT", server) : Promise.resolve(emptyResult()),
  ]);
  if (!mx.ok && !txt.ok) {
    report.findings.push(f("netFail", "fail"));
    return report;
  }
  if (mx.status === 3 || txt.status === 3) {
    report.findings.push(f("noDomain", "fail"));
    return report;
  }
  if (mx.ok) {
    const hosts = sortMx(mx.answers.filter((a) => a.type === 15)).map((a) => displayData(a));
    report.mx = hosts;
    if (hosts.length === 0) {
      report.findings.push(f("mxNone", "warn"));
    } else if (hosts.length === 1 && hosts[0] === "0 .") {
      report.findings.push(f("mxNull", "info"));
    } else {
      report.findings.push(f("mxOk", "pass", [String(hosts.length), hosts[0] ?? ""]));
    }
  } else {
    report.findings.push(f("partialFail", "warn", ["MX"]));
  }
  if (txt.ok) {
    const spfRecs = txtRecords(txt).filter((t) => isSpf(t));
    report.spf = spfRecs[0] ?? "";
    analyzeSpf(spfRecs).forEach((x) => report.findings.push(x));
  } else {
    report.findings.push(f("partialFail", "warn", ["SPF"]));
  }
  if (dmarc.ok) {
    const dmarcRecs = txtRecords(dmarc).filter((t) => isDmarc(t));
    report.dmarc = dmarcRecs[0] ?? "";
    analyzeDmarc(dmarcRecs).forEach((x) => report.findings.push(x));
  } else {
    report.findings.push(f("partialFail", "warn", ["DMARC"]));
  }
  if (selName.length === 0) {
    report.findings.push(f("dkimSkip", "info"));
  } else if (dkim.ok) {
    const recs = txtRecords(dkim);
    report.dkim = recs;
    const state = dkimState(recs);
    if (state === "ok") {
      report.findings.push(f("dkimFound", "pass", [selector]));
    } else if (state === "revoked") {
      report.findings.push(f("dkimRevoked", "warn", [selector]));
    } else {
      report.findings.push(f("dkimMissing", "warn", [selector]));
    }
  } else {
    report.findings.push(f("partialFail", "warn", ["DKIM"]));
  }
  return report;
}

export async function findSelectors(domain: string, server: string): Promise<string[]> {
  const results = await Promise.all(
    COMMON_SELECTORS.map(async (s) => {
      const r = await queryDns(s + "._domainkey." + domain, "TXT", server);
      const recs = r.ok ? txtRecords(r) : [];
      return dkimState(recs) === "ok" ? s : "";
    }),
  );
  return results.filter((s) => s.length > 0);
}

export function countLevels(findings: Finding[]): Counts {
  return {
    pass: findings.filter((x) => x.level === "pass").length,
    warn: findings.filter((x) => x.level === "warn").length,
    fail: findings.filter((x) => x.level === "fail").length,
  };
}

export function pushRecent(list: string[], d: string): string[] {
  return [d].concat(list.filter((x) => x !== d)).slice(0, MAX_RECENT);
}

export function defaultSettings(): DnsSettings {
  return { server: "google", tab: "lookup", type: ALL_ID, recent: [] };
}

export function saveSettings(s: DnsSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    return;
  }
}

export function loadSettings(): DnsSettings {
  const base = defaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) {
      return base;
    }
    const o = objOf(JSON.parse(raw));
    const server = str(o.server);
    const tab = str(o.tab);
    const type = str(o.type);
    const recentRaw = Array.isArray(o.recent) ? o.recent : [];
    const recent = recentRaw
      .map((x: unknown) => str(x))
      .filter((x: string) => isValidDomain(x))
      .slice(0, MAX_RECENT);
    const typeOk = type === ALL_ID ? true : TYPE_IDS.includes(type);
    return {
      server: SERVER_IDS.includes(server) ? server : "google",
      tab: TAB_IDS.includes(tab) ? tab : "lookup",
      type: typeOk ? type : ALL_ID,
      recent,
    };
  } catch {
    return base;
  }
}
