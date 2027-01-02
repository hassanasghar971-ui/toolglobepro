// File path: lib/ip-address-converter-engine.ts (verify exact path in your repo)
/* Pure logic, no DOM. */
export const MAX_LINES = 2000;
export const MAX_LINE_CHARS = 200;
export const MAX_TOTAL_CHARS = 200000;
export interface Row {
  id: string;
  value: string;
}
export interface Parsed {
  ok: boolean;
  code: string;
  family: string;
  v4: number;
  g: number[];
  zone: string;
  form: string;
}
export interface Result {
  ok: boolean;
  code: string;
  input: string;
  family: string;
  form: string;
  zone: string;
  kind: string;
  main: string;
  rows: Row[];
}
export interface Many {
  items: Result[];
  total: number;
  ok: number;
  bad: number;
  v4: number;
  v6: number;
  publicCount: number;
  cut: boolean;
}
export const EXAMPLE_ONE = "192.168.1.1";
export const EXAMPLE_MANY = [
  "192.168.1.1",
  "8.8.8.8",
  "10.0.0.5",
  "2001:db8::1",
  "fe80::1",
  "3232235777",
  "0x7F000001",
  "not-an-ip",
].join("\n");
const BIN_SPACED = /^[01]{8}([. ][01]{8}){3}$/;
function fail(code: string): Parsed {
  return { ok: false, code: code, family: "", v4: 0, g: [], zone: "", form: "" };
}
function okV4(n: number, form: string): Parsed {
  return { ok: true, code: "", family: "v4", v4: n, g: [], zone: "", form: form };
}
function okV6(g: number[], form: string, zone: string): Parsed {
  return { ok: true, code: "", family: "v6", v4: 0, g: g, zone: zone, form: form };
}
export function blankResult(): Result {
  return { ok: false, code: "failed", input: "", family: "", form: "", zone: "", kind: "", main: "", rows: [] };
}
export function emptyMany(): Many {
  return { items: [], total: 0, ok: 0, bad: 0, v4: 0, v6: 0, publicCount: 0, cut: false };
}
export function toDotted(n: number): string {
  return (
    String(n >>> 24) +
    "." +
    String((n >>> 16) & 255) +
    "." +
    String((n >>> 8) & 255) +
    "." +
    String(n & 255)
  );
}
function parseDotted(s: string): Parsed {
  const parts = s.split(".");
  if (parts.length !== 4) return fail("v4parts");
  let n = 0;
  for (let i = 0; i < 4; i++) {
    const p = parts[i] ?? "";
    if (p === "") return fail("v4empty");
    if (!/^[0-9]+$/.test(p)) return fail("v4chars");
    if (p.length > 1 && p.startsWith("0")) return fail("v4zero");
    if (p.length > 3) return fail("v4range");
    const v = parseInt(p, 10);
    if (v > 255) return fail("v4range");
    n = n * 256 + v;
  }
  return okV4(n, "dotted");
}
function decToGroups(s: string): number[] {
  let digits: number[] = s.split("").map(function (c) {
    return c.charCodeAt(0) - 48;
  });
  const g: number[] = [];
  for (let k = 0; k < 8; k++) {
    let rem = 0;
    const next: number[] = [];
    for (const d of digits) {
      const cur = rem * 10 + d;
      const q = Math.floor(cur / 65536);
      rem = cur % 65536;
      if (next.length > 0 || q > 0) next.push(q);
    }
    g.unshift(rem);
    digits = next;
  }
  return digits.length === 0 ? g : [];
}
function parseInteger(s: string): Parsed {
  const t = s.replace(/^0+/, "");
  if (t.length <= 10) {
    const n = t === "" ? 0 : Number(t);
    if (n <= 4294967295) return okV4(n, "integer");
  }
  if (t.length > 39) return fail("v6big");
  const g = decToGroups(t);
  if (g.length === 0) return fail("v6big");
  return okV6(g, "ipv6int", "");
}
function parseHex(s: string): Parsed {
  const h = s.slice(2).replace(/^0+/, "");
  if (h.length <= 8) return okV4(h === "" ? 0 : parseInt(h, 16), "hex");
  if (h.length > 32) return fail("v6big");
  const p = h.padStart(32, "0");
  const g: number[] = [];
  for (let i = 0; i < 8; i++) {
    g.push(parseInt(p.slice(i * 4, i * 4 + 4), 16));
  }
  return okV6(g, "ipv6hex", "");
}
function hexNums(a: string[]): number[] {
  return a.map(function (h) {
    return parseInt(h, 16);
  });
}
function parseV6(input: string): Parsed {
  let s = input;
  if (s.startsWith("[") && s.endsWith("]")) s = s.slice(1, s.length - 1);
  let zone = "";
  const pct = s.indexOf("%");
  if (pct >= 0) {
    zone = s.slice(pct + 1);
    s = s.slice(0, pct);
    if (zone === "") return fail("v6zone");
  }
  if (s.indexOf(".") >= 0) {
    const cut = s.lastIndexOf(":");
    if (cut < 0) return fail("v6chars");
    const tail = parseDotted(s.slice(cut + 1));
    if (!tail.ok) return fail("v6tail");
    s = s.slice(0, cut + 1) + (tail.v4 >>> 16).toString(16) + ":" + (tail.v4 & 65535).toString(16);
  }
  if (!/^[0-9a-fA-F:]+$/.test(s)) return fail("v6chars");
  const halves = s.split("::");
  if (halves.length > 2) return fail("v6dots");
  const headRaw = halves[0] ?? "";
  const tailRaw = halves.length === 2 ? (halves[1] ?? "") : "";
  const head: string[] = headRaw === "" ? [] : headRaw.split(":");
  const tailParts: string[] = tailRaw === "" ? [] : tailRaw.split(":");
  const all = head.concat(tailParts);
  for (const h of all) {
    if (h === "") return fail("v6empty");
    if (h.length > 4) return fail("v6group");
  }
  if (halves.length === 2) {
    if (all.length > 7) return fail("v6count");
    const zeros: number[] = [];
    for (let i = 0; i < 8 - all.length; i++) zeros.push(0);
    return okV6(hexNums(head).concat(zeros, hexNums(tailParts)), "ipv6", zone);
  }
  if (all.length !== 8) return fail("v6count");
  return okV6(hexNums(all), "ipv6", zone);
}
export function parseAddress(raw: string): Parsed {
  const s = raw.trim();
  if (s === "") return fail("empty");
  if (s.length > MAX_LINE_CHARS) return fail("long");
  if (BIN_SPACED.test(s) || /^[01]{32}$/.test(s)) {
    const bits = s.replace(/[. ]/g, "");
    return okV4(parseInt(bits, 2), "binary");
  }
  if (s.indexOf("/") >= 0) return fail("cidr");
  if (/^[0-9]+\.[0-9.]+:[0-9]+$/.test(s)) return fail("port");
  if (/^\[.*\]:[0-9]+$/.test(s)) return fail("port");
  if (s.indexOf(":") >= 0 || s.startsWith("[")) return parseV6(s);
  if (/^0[xX][0-9a-fA-F]+$/.test(s)) return parseHex(s);
  if (/^[0-9]+$/.test(s)) return parseInteger(s);
  if (s.indexOf(".") >= 0) {
    if (!/^[0-9.]+$/.test(s)) return fail(/[g-wyz]/i.test(s) ? "unknown" : "v4chars");
    return parseDotted(s);
  }
  return fail("unknown");
}
function mk(a: number, b: number, c: number, d: number): number {
  return ((a * 256 + b) * 256 + c) * 256 + d;
}
const V4_RANGES: [number, number, string][] = [
  [mk(255, 255, 255, 255), 32, "broadcast"],
  [mk(0, 0, 0, 0), 32, "unspecified"],
  [mk(0, 0, 0, 0), 8, "thisNetwork"],
  [mk(10, 0, 0, 0), 8, "private"],
  [mk(100, 64, 0, 0), 10, "cgnat"],
  [mk(127, 0, 0, 0), 8, "loopback"],
  [mk(169, 254, 0, 0), 16, "linkLocal"],
  [mk(172, 16, 0, 0), 12, "private"],
  [mk(192, 0, 0, 0), 24, "protocol"],
  [mk(192, 0, 2, 0), 24, "documentation"],
  [mk(192, 168, 0, 0), 16, "private"],
  [mk(198, 18, 0, 0), 15, "benchmarking"],
  [mk(198, 51, 100, 0), 24, "documentation"],
  [mk(203, 0, 113, 0), 24, "documentation"],
  [mk(224, 0, 0, 0), 4, "multicast"],
  [mk(240, 0, 0, 0), 4, "reserved"],
];
export const RANGE_V4: Row[] = V4_RANGES.slice()
  .sort(function (x, y) { return x[0] - y[0] || y[1] - x[1]; })
  .map(function (r) {
    return { id: r[2], value: toDotted(r[0]) + "/" + String(r[1]) };
  });
export const RANGE_V6: Row[] = [
  { id: "unspecified", value: "::/128" },
  { id: "loopback", value: "::1/128" },
  { id: "mapped", value: "::ffff:0:0/96" },
  { id: "nat64", value: "64:ff9b::/96" },
  { id: "discard", value: "100::/64" },
  { id: "teredo", value: "2001::/32" },
  { id: "benchmarking", value: "2001:2::/48" },
  { id: "documentation", value: "2001:db8::/32" },
  { id: "sixToFour", value: "2002::/16" },
  { id: "documentation", value: "3fff::/20" },
  { id: "ula", value: "fc00::/7" },
  { id: "linkLocal", value: "fe80::/10" },
  { id: "multicast", value: "ff00::/8" },
];
function inRange(n: number, base: number, bits: number): boolean {
  const size = Math.pow(2, 32 - bits);
  return n >= base && n < base + size;
}
export function classifyV4(n: number): string {
  for (const r of V4_RANGES) {
    if (inRange(n, r[0], r[1])) return r[2];
  }
  return "public";
}
function zeroRun(g: number[], from: number, to: number): boolean {
  for (let i = from; i < to; i++) {
    if ((g[i] ?? 0) !== 0) return false;
  }
  return true;
}
function isMapped(g: number[]): boolean {
  return zeroRun(g, 0, 5) && (g[5] ?? 0) === 0xffff;
}
function isNat64(g: number[]): boolean {
  return (g[0] ?? 0) === 0x64 && (g[1] ?? 0) === 0xff9b && zeroRun(g, 2, 6);
}
export function classifyV6(g: number[]): string {
  const a = g[0] ?? 0;
  const b = g[1] ?? 0;
  if (zeroRun(g, 0, 8)) return "unspecified";
  if (zeroRun(g, 0, 7) && (g[7] ?? 0) === 1) return "loopback";
  if (isMapped(g)) return "mapped";
  if (isNat64(g)) return "nat64";
  if (a === 0x100 && zeroRun(g, 1, 4)) return "discard";
  if (a === 0x2001 && b === 0x0002 && (g[2] ?? 0) === 0) return "benchmarking";
  if (a === 0x3fff && (b & 0xf000) === 0) return "documentation";
  if (a === 0x2001 && b === 0x0db8) return "documentation";
  if (a === 0x2001 && b === 0) return "teredo";
  if (a === 0x2002) return "sixToFour";
  if ((a & 0xfe00) === 0xfc00) return "ula";
  if ((a & 0xffc0) === 0xfe80) return "linkLocal";
  if ((a & 0xff00) === 0xff00) return "multicast";
  if ((a & 0xe000) === 0x2000) return "public";
  return "reserved";
}
export function isPublicKind(id: string): boolean {
  return id === "public";
}
function hex4(n: number): string {
  return n.toString(16).padStart(4, "0");
}
export function v6Full(g: number[]): string {
  return g
    .map(function (x) {
      return hex4(x);
    })
    .join(":");
}
export function v6Short(g: number[]): string {
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;
  for (let i = 0; i < 8; i++) {
    if ((g[i] ?? 0) === 0) {
      if (curStart < 0) {
        curStart = i;
        curLen = 0;
      }
      curLen++;
      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }
  const part = function (a: number[]): string {
    return a
      .map(function (x) {
        return x.toString(16);
      })
      .join(":");
  };
  if (bestLen < 2) return part(g);
  return part(g.slice(0, bestStart)) + "::" + part(g.slice(bestStart + bestLen));
}
function groupsToDecimal(g: number[]): string {
  const digits: number[] = [0];
  for (const part of g) {
    let carry = part;
    for (let i = 0; i < digits.length; i++) {
      const cur = (digits[i] ?? 0) * 65536 + carry;
      digits[i] = cur % 10;
      carry = Math.floor(cur / 10);
    }
    while (carry > 0) {
      digits.push(carry % 10);
      carry = Math.floor(carry / 10);
    }
  }
  return digits.slice().reverse().join("");
}
function caser(upper: boolean) {
  return function (s: string): string {
    return upper ? s.toUpperCase() : s.toLowerCase();
  };
}
function binaryDotted(n: number): string {
  return [24, 16, 8, 0]
    .map(function (sh) {
      return ((n >>> sh) & 255).toString(2).padStart(8, "0");
    })
    .join(".");
}
function reverseV4(n: number): string {
  return String(n & 255) + "." + String((n >>> 8) & 255) + "." + String((n >>> 16) & 255) + "." + String(n >>> 24) + ".in-addr.arpa";
}
function classLetter(n: number): string {
  const first = n >>> 24;
  return first < 128 ? "A" : first < 192 ? "B" : first < 224 ? "C" : first < 240 ? "D" : "E";
}
function buildV4(p: Parsed, input: string, upper: boolean): Result {
  const n = p.v4;
  const c = caser(upper);
  const dotted = toDotted(n);
  const g = [0, 0, 0, 0, 0, 0xffff, Math.floor(n / 65536), n % 65536];
  const rows: Row[] = [
    { id: "dotted", value: dotted },
    { id: "number", value: String(n) },
    { id: "hex", value: "0x" + c(n.toString(16).padStart(8, "0")) },
    { id: "binary", value: binaryDotted(n) },
    { id: "mapped", value: c(v6Short(g)) },
    { id: "reverse", value: reverseV4(n) },
    { id: "class", value: classLetter(n) },
  ];
  return { ok: true, code: "", input: input, family: "v4", form: p.form, zone: "", kind: classifyV4(n), main: dotted, rows: rows };
}
function buildV6(p: Parsed, input: string, upper: boolean): Result {
  const g = p.g;
  const c = caser(upper);
  const full = v6Full(g);
  const flat = full.split(":").join("");
  const short = v6Short(g);
  const rows: Row[] = [
    { id: "short", value: c(short) },
    { id: "full", value: c(full) },
    { id: "number", value: groupsToDecimal(g) },
    { id: "hex", value: "0x" + c(flat) },
    { id: "reverse", value: c(flat.split("").reverse().join(".")) + ".ip6.arpa" },
  ];
  let kind = classifyV6(g);
  const mapped = isMapped(g);
  if (mapped || isNat64(g)) {
    const n = (g[6] ?? 0) * 65536 + (g[7] ?? 0);
    const d = toDotted(n);
    rows.push({ id: "mixed", value: (mapped ? c("::ffff:") : c("64:ff9b::")) + d });
    rows.push({ id: "embedded", value: d });
    if (mapped) kind = classifyV4(n);
  }
  return { ok: true, code: "", input: input, family: "v6", form: p.form, zone: p.zone, kind: kind, main: c(short), rows: rows };
}
export function convert(raw: string, upper: boolean): Result {
  const input = raw.trim();
  const p = parseAddress(raw);
  if (!p.ok) {
    return { ok: false, code: p.code, input: input, family: "", form: "", zone: "", kind: "", main: "", rows: [] };
  }
  return p.family === "v4" ? buildV4(p, input, upper) : buildV6(p, input, upper);
}
export function tokenise(text: string): string[] {
  const out: string[] = [];
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const pieces = line.split(/[,;\t]/);
    for (const piece of pieces) {
      const t = piece.trim();
      if (t === "") continue;
      if (/\s/.test(t) && !BIN_SPACED.test(t)) {
        const words = t.split(/\s+/);
        for (const w of words) {
          if (w !== "") out.push(w);
        }
      } else {
        out.push(t);
      }
    }
  }
  return out;
}
export function convertMany(text: string, upper: boolean): Many {
  const toks = tokenise(text);
  const cut = toks.length > MAX_LINES;
  const use = cut ? toks.slice(0, MAX_LINES) : toks;
  const items: Result[] = [];
  let ok = 0;
  let bad = 0;
  let v4 = 0;
  let v6 = 0;
  let publicCount = 0;
  for (const t of use) {
    const r = convert(t, upper);
    items.push(r);
    if (r.ok) {
      ok++;
      if (r.family === "v4") v4++;
      else v6++;
      if (isPublicKind(r.kind)) publicCount++;
    } else {
      bad++;
    }
  }
  return { items: items, total: use.length, ok: ok, bad: bad, v4: v4, v6: v6, publicCount: publicCount, cut: cut };
}
export function columnValue(r: Result, id: string): string {
  if (!r.ok) return "";
  if (id === "standard") return r.main;
  if (id === "kind") return r.kind;
  for (const row of r.rows) {
    if (row.id === id) return row.value;
  }
  return "";
}
function csvCell(s: string): string {
  let v = s;
  if (/^[=+\-@]/.test(v)) v = "'" + v;
  if (/[",\r\n]/.test(v)) v = '"' + v.split('"').join('""') + '"';
  return v;
}
export function csvFor(
  items: Result[],
  heads: Record<string, string>,
  kindLabel: (id: string) => string,
  problemLabel: (code: string) => string
): string {
  const ids = ["standard", "number", "hex", "binary", "full", "reverse"];
  const head = ["input"]
    .concat(ids, ["kind", "problem"])
    .map(function (id) {
      return csvCell(heads[id] ?? id);
    });
  const lines: string[] = [head.join(",")];
  for (const r of items) {
    const cells: string[] = [r.input];
    for (const id of ids) cells.push(columnValue(r, id));
    cells.push(r.ok ? kindLabel(r.kind) : "");
    cells.push(r.ok ? "" : problemLabel(r.code));
    lines.push(
      cells
        .map(function (x) {
          return csvCell(x);
        })
        .join(",")
    );
  }
  return lines.join("\r\n") + "\r\n";
}
