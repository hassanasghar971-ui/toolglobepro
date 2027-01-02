/* Email header analyzer engine: pure text work, no DOM. */
export const TAB_KEYS = ["checks", "route", "headers"];
export const ORDER_KEYS = ["old", "new"];
export const ZONE_KEYS = ["utc", "local"];
export const MAX_CHARS = 200000;
export const MAX_FILE_BYTES = 400000;
export const MAX_HEADERS = 600;
export const MAX_HOPS = 60;
export const SLOW_HOP_SECONDS = 3600;
export const EXAMPLE_HEADERS = [
  "Delivered-To: sam@example.net",
  "Received: by 2002:a05:6000:1 with SMTP id x1csp1;",
  "        Tue, 3 Nov 2026 10:12:09 -0800 (PST)",
  "Received: from mail-out.example.org (mail-out.example.org [203.0.113.25])",
  "        by mx.example.net with ESMTPS id abc123",
  "        for <sam@example.net>;",
  "        Tue, 3 Nov 2026 10:12:07 -0800 (PST)",
  "Received: from app01.internal.example.org (app01.internal.example.org [198.51.100.7])",
  "        by mail-out.example.org with ESMTP id def456;",
  "        Tue, 3 Nov 2026 18:12:04 +0000 (UTC)",
  "Authentication-Results: mx.example.net;",
  "        spf=pass smtp.mailfrom=bounce.example.org;",
  "        dkim=pass header.d=example.org;",
  "        dmarc=pass header.from=example.org",
  "Return-Path: <bounce@bounce.example.org>",
  "DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=example.org; s=sel1;",
  "        h=from:to:subject:date; bh=abc=; b=xyz=",
  "From: Alex Reed <alex@example.org>",
  "To: Sam <sam@example.net>",
  "Subject: Your order has shipped",
  "Date: Tue, 3 Nov 2026 18:12:03 +0000",
  "Message-ID: <20261103181203.1234@example.org>",
].join("\n");
export interface HeaderLine {
  name: string;
  label: string;
  value: string;
}
export interface Address {
  name: string;
  addr: string;
  domain: string;
}
export interface Hop {
  fromHost: string;
  byHost: string;
  proto: string;
  ip: string;
  privateIp: boolean;
  dateText: string;
  ts: number;
  hasTs: boolean;
  delay: number;
  hasDelay: boolean;
}
export interface Finding {
  level: string;
  code: string;
  arg: string;
}
export interface Analysis {
  code: string;
  headers: HeaderLine[];
  badLines: number;
  bodyIgnored: boolean;
  from: Address;
  to: string;
  subject: string;
  date: string;
  replyTo: Address;
  returnPath: Address;
  messageId: string;
  hops: Hop[];
  spf: string;
  dkim: string;
  dmarc: string;
  dkimDomains: string[];
  findings: Finding[];
  totalSeconds: number;
  hasTotal: boolean;
}
export const EMPTY_ADDRESS: Address = { name: "", addr: "", domain: "" };
function blank(code: string): Analysis {
  return {
    code,
    headers: [],
    badLines: 0,
    bodyIgnored: false,
    from: EMPTY_ADDRESS,
    to: "",
    subject: "",
    date: "",
    replyTo: EMPTY_ADDRESS,
    returnPath: EMPTY_ADDRESS,
    messageId: "",
    hops: [],
    spf: "",
    dkim: "",
    dmarc: "",
    dkimDomains: [],
    findings: [],
    totalSeconds: 0,
    hasTotal: false,
  };
}
/* Decode =?UTF-8?B?...?= and =?UTF-8?Q?...?= words found in subjects and names. */
export function decodeWords(input: string): string {
  const s = input.replace(/\?=\s+=\?/g, "?==?");
  return s.replace(/=\?([^?\s]+)\?([bBqQ])\?([^?]*)\?=/g, (whole: string, cs: string, enc: string, body: string) => {
    try {
      const bytes: number[] = [];
      if (enc.toLowerCase() === "b") {
        const bin = atob(body);
        for (let i = 0; i < bin.length; i++) bytes.push(bin.charCodeAt(i));
      } else {
        const q = body.replace(/_/g, " ");
        for (let i = 0; i < q.length; i++) {
          const ch = q.charAt(i);
          const hex = q.slice(i + 1, i + 3);
          if (ch === "=" && /^[0-9a-fA-F]{2}$/.test(hex)) {
            bytes.push(parseInt(hex, 16));
            i += 2;
          } else {
            bytes.push(q.charCodeAt(i) & 255);
          }
        }
      }
      let label = cs.toLowerCase();
      const star = label.indexOf("*");
      if (star >= 0) label = label.slice(0, star);
      try {
        return new TextDecoder(label).decode(new Uint8Array(bytes) as BufferSource);
      } catch (e) {
        return new TextDecoder("utf-8").decode(new Uint8Array(bytes) as BufferSource);
      }
    } catch (e) {
      return whole;
    }
  });
}
// Blanks out (comments) but keeps the length, so positions still line up
function maskComments(s: string): string {
  let depth = 0;
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === "(") depth++;
    out += depth > 0 ? " " : c;
    if (c === ")" && depth > 0) depth--;
  }
  return out;
}
function cleanAuth(v: string): string {
  return maskComments(v.replace(/"[^"]*"/g, '""'));
}
function servId(v: string): string {
  const first = (cleanAuth(v).split(";")[0] ?? "").trim();
  return first.indexOf("=") >= 0 ? "" : (first.split(/\s+/)[0] ?? "").toLowerCase();
}
function baseDomain(d: string): string {
  const p = d.replace(/\.$/, "").split(".");
  const tld = p[p.length - 1] ?? "";
  const sld = p[p.length - 2] ?? "";
  const n = tld.length === 2 && /^(co|com|net|org|gov|edu|ac)$/.test(sld) ? 3 : 2;
  return p.slice(-n).join(".");
}
export function related(a: string, b: string): boolean {
  return a !== "" && b !== "" && baseDomain(a) === baseDomain(b);
}
export function parseAddress(raw: string): Address {
  const value = raw.trim(); // parse first, decode only the name
  let addr = "";
  let name = value;
  const angles = Array.from(value.matchAll(/<([^<>\s]+@[^<>\s]+)>/g));
  const found = angles[angles.length - 1] ?? /([^\s<>",;()]+@[^\s<>",;()]+)/.exec(value);
  if (found) {
    const start = found.index ?? 0;
    addr = (found[1] ?? "").trim();
    name = value.slice(0, start) + value.slice(start + found[0].length);
  }
  name = decodeWords(name.trim().replace(/^"+|"+$/g, "")).trim();
  const at = addr.lastIndexOf("@");
  const domain = at >= 0 ? addr.slice(at + 1).toLowerCase() : "";
  return { name, addr, domain };
}
function firstHeader(headers: HeaderLine[], name: string): string {
  for (const h of headers) {
    if (h.name === name) return h.value;
  }
  return "";
}
export function parseTime(text: string): number {
  const s = text.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  if (s === "") return -1;
  const v = Date.parse(s);
  return isNaN(v) ? -1 : v;
}
function isPrivateIp(ip: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (!m) return ip === "::1" || /^(f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):/i.test(ip);
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 169 && b === 254) return true;
  return false;
}
function parseHop(value: string): Hop {
  const semi = value.lastIndexOf(";");
  const dateText = semi >= 0 ? value.slice(semi + 1).trim() : "";
  const head = semi >= 0 ? value.slice(0, semi) : value;
  const open = maskComments(head);
  const fromM = /^\s*from\s+(\S+)/i.exec(open);
  const byM = /\bby\s+(\S+)/i.exec(open);
  const withM = /\bwith\s+(\S+)/i.exec(open);
  const fromPart = byM ? head.slice(0, byM.index) : head;
  const ipM =
    /\([^()]*\[(?:IPv6:)?([0-9a-fA-F:.]{3,45})\]/.exec(fromPart) ??
    /\[(?:IPv6:)?([0-9a-fA-F:.]{3,45})\]/.exec(fromPart) ??
    /\((\d{1,3}(?:\.\d{1,3}){3}|[0-9a-fA-F]{0,4}(?::[0-9a-fA-F]{0,4}){2,7})\)/.exec(fromPart);
  const ip = ipM ? (ipM[1] ?? "") : "";
  const ts = parseTime(dateText);
  return {
    fromHost: fromM ? (fromM[1] ?? "") : "",
    byHost: byM ? (byM[1] ?? "") : "",
    proto: withM ? (withM[1] ?? "") : "",
    ip,
    privateIp: isPrivateIp(ip),
    dateText,
    ts,
    hasTs: ts >= 0,
    delay: 0,
    hasDelay: false,
  };
}
function authResult(headers: HeaderLine[], mech: string): string {
  const all = headers.filter((h) => h.name === "authentication-results");
  const top = all[0];
  let trusted: HeaderLine[] = [];
  if (top) {
    const id = servId(top.value);
    trusted = id === "" ? [top] : all.filter((h) => servId(h.value) === id);
  }
  const results: string[] = [];
  for (const h of trusted) {
    const re = new RegExp("(?:^|;)\\s*" + mech + "\\s*=\\s*([a-z]+)", "gi");
    const clean = cleanAuth(h.value);
    let m = re.exec(clean);
    while (m) {
      results.push((m[1] ?? "").toLowerCase());
      m = re.exec(clean);
    }
  }
  if (mech === "dkim" && results.includes("pass")) return "pass";
  if (results.length > 0) return results[0] ?? "";
  if (mech === "spf") {
    const w = /^\s*([a-z]+)/i.exec(firstHeader(headers, "received-spf"));
    if (w) return (w[1] ?? "").toLowerCase();
  }
  return "";
}
function levelFor(r: string): string {
  if (r === "") return "note";
  if (r === "pass") return "ok";
  if (r === "bestguesspass") return "ok";
  if (r === "fail") return "bad";
  if (r === "permerror") return "bad";
  return "warn";
}
export function fmtSeconds(n: number): string {
  const s = Math.max(0, Math.round(n));
  if (s < 60) return s + " s";
  if (s < 3600) return Math.floor(s / 60) + " min " + (s % 60) + " s";
  const h = Math.floor(s / 3600);
  return h + " h " + Math.floor((s % 3600) / 60) + " min";
}
const TIME_OPTS = {
  hourCycle: "h23",
  year: "numeric",
  month: "short",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
} as const;
export function fmtTime(ts: number, zone: string): string {
  try {
    const d = new Date(ts);
    if (zone === "utc") return d.toLocaleString("en-GB", { ...TIME_OPTS, timeZone: "UTC" }) + " UTC";
    return d.toLocaleString("en-GB", { ...TIME_OPTS, timeZoneName: "short" });
  } catch (e) {
    return new Date(ts).toISOString();
  }
}
export function countLevels(list: Finding[]): Record<string, number> {
  const out: Record<string, number> = { ok: 0, note: 0, warn: 0, bad: 0 };
  for (const f of list) out[f.level] = (out[f.level] ?? 0) + 1;
  return out;
}
export function analyze(input: string): Analysis {
  const text = input.length > MAX_CHARS ? input.slice(0, MAX_CHARS) : input;
  const norm = text.replace(/\r\n?/g, "\n").replace(/^(?:[ \t]*\n)+/, "");
  if (norm.trim() === "") return blank("empty");
  const cutAt = norm.indexOf("\n\n");
  const block = cutAt >= 0 ? norm.slice(0, cutAt) : norm;
  const bodyIgnored = cutAt >= 0 && norm.slice(cutAt).trim() !== "";
  const unfolded = block.replace(/\n[ \t]+/g, " ");
  const headers: HeaderLine[] = [];
  let badLines = 0;
  for (const line of unfolded.split("\n")) {
    if (line.trim() === "") continue;
    const m = /^([!-9;-~]+):[ \t]*(.*)$/.exec(line);
    if (m) {
      if (headers.length < MAX_HEADERS) {
        const label = m[1] ?? "";
        headers.push({ name: label.toLowerCase(), label, value: (m[2] ?? "").trim() });
      }
    } else {
      badLines++;
    }
  }
  if (headers.length === 0) return blank("nohead");
  const from = parseAddress(firstHeader(headers, "from"));
  const replyTo = parseAddress(firstHeader(headers, "reply-to"));
  const returnPath = parseAddress(firstHeader(headers, "return-path"));
  const to = decodeWords(firstHeader(headers, "to"));
  const subject = decodeWords(firstHeader(headers, "subject"));
  const date = firstHeader(headers, "date");
  const messageId = firstHeader(headers, "message-id");
  const hops = headers
    .filter((h) => h.name === "received")
    .slice(0, MAX_HOPS)
    .map((h) => parseHop(h.value))
    .reverse();
  for (let i = 1; i < hops.length; i++) {
    const prev = hops[i - 1];
    const cur = hops[i];
    if (prev && cur && prev.hasTs && cur.hasTs) {
      cur.delay = Math.round((cur.ts - prev.ts) / 1000);
      cur.hasDelay = true;
    }
  }
  const stamped = hops.filter((h) => h.hasTs);
  const firstStamp = stamped[0];
  const lastStamp = stamped[stamped.length - 1];
  let totalSeconds = 0;
  let hasTotal = false;
  if (firstStamp && lastStamp && stamped.length > 1) {
    totalSeconds = Math.round((lastStamp.ts - firstStamp.ts) / 1000);
    hasTotal = totalSeconds >= 0;
  }
  const dkimDomains: string[] = [];
  for (const h of headers) {
    if (h.name !== "dkim-signature") continue;
    for (const part of h.value.split(";")) {
      const kv = /^\s*d\s*=\s*(\S+)\s*$/.exec(part);
      if (kv) {
        const d = (kv[1] ?? "").toLowerCase();
        if (d !== "" && !dkimDomains.includes(d)) dkimDomains.push(d);
      }
    }
  }
  const spf = authResult(headers, "spf");
  const dkim = authResult(headers, "dkim");
  const dmarc = authResult(headers, "dmarc");
  const findings: Finding[] = [];
  findings.push({ level: levelFor(spf), code: "spf", arg: spf });
  findings.push({ level: levelFor(dkim), code: "dkim", arg: dkim });
  findings.push({ level: levelFor(dmarc), code: "dmarc", arg: dmarc });
  const shown = /[^\s<>"'()]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/i.exec(from.name);
  if (from.addr === "") {
    findings.push({ level: "warn", code: "noFrom", arg: "" });
  } else if (shown && shown[0].toLowerCase() !== from.addr.toLowerCase()) {
    findings.push({ level: "warn", code: "nameAddr", arg: from.addr });
  }
  if (headers.filter((h) => h.name === "from").length > 1) {
    findings.push({ level: "warn", code: "multiFrom", arg: "" });
  }
  if (dkimDomains.length > 0 && from.domain !== "") {
    let any = false;
    for (const d of dkimDomains) {
      if (related(d, from.domain)) any = true;
    }
    if (!any) findings.push({ level: "warn", code: "dkimDomain", arg: dkimDomains.join(", ") });
  }
  if (returnPath.domain !== "" && from.domain !== "" && !related(returnPath.domain, from.domain)) {
    findings.push({ level: "note", code: "returnPath", arg: returnPath.domain });
  }
  if (replyTo.domain !== "" && from.domain !== "" && !related(replyTo.domain, from.domain)) {
    findings.push({ level: "warn", code: "replyTo", arg: replyTo.domain });
  }
  if (hops.length === 0) findings.push({ level: "warn", code: "noReceived", arg: "" });
  if (messageId === "") findings.push({ level: "note", code: "noMessageId", arg: "" });
  if (date === "") findings.push({ level: "note", code: "noDate", arg: "" });
  let negative = false;
  let maxDelay = 0;
  for (const h of hops) {
    if (h.hasDelay && h.delay < 0) negative = true;
    if (h.hasDelay && h.delay > maxDelay) maxDelay = h.delay;
  }
  if (negative) findings.push({ level: "note", code: "clock", arg: "" });
  if (maxDelay > SLOW_HOP_SECONDS) findings.push({ level: "note", code: "slow", arg: fmtSeconds(maxDelay) });
  return {
    code: "",
    headers,
    badLines,
    bodyIgnored,
    from,
    to,
    subject,
    date,
    replyTo,
    returnPath,
    messageId,
    hops,
    spf,
    dkim,
    dmarc,
    dkimDomains,
    findings,
    totalSeconds,
    hasTotal,
  };
}
