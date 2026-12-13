export interface Part {
  text: string;
  italic: boolean;
}

export type Parts = Part[];

export interface Person {
  first: string;
  last: string;
}

export interface Source {
  id: number;
  type: string;
  authors: Person[];
  org: string;
  title: string;
  site: string;
  publisher: string;
  place: string;
  edition: string;
  journal: string;
  volume: string;
  issue: string;
  pages: string;
  year: string;
  month: string;
  day: string;
  url: string;
  doi: string;
  accessed: string;
}

export interface CitationDraft {
  style: string;
  source: Source;
  list: Source[];
  sort: boolean;
  nextId: number;
}

export const STYLE_IDS: string[] = ["apa", "mla", "chicago", "harvard"];
export const TYPE_IDS: string[] = ["website", "book", "article"];
export const MAX_AUTHORS = 10;
export const MAX_SOURCES = 200;
export const FIELD_MAX = 300;
export const DRAFT_KEY = "tgp-citation-draft";

const MONTHS_FULL: string[] = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_MLA: string[] = [
  "Jan.",
  "Feb.",
  "Mar.",
  "Apr.",
  "May",
  "June",
  "July",
  "Aug.",
  "Sept.",
  "Oct.",
  "Nov.",
  "Dec.",
];

const STOP_WORDS: string[] = ["a", "an", "the", "of", "to", "in", "on", "and", "for", "or"];

const SMALL_WORDS: string[] = [
  "a",
  "an",
  "the",
  "and",
  "but",
  "or",
  "for",
  "nor",
  "on",
  "at",
  "to",
  "from",
  "by",
  "of",
  "in",
  "as",
  "vs",
  "via",
];

interface Ymd {
  y: string;
  m: number;
  d: number;
}

const NO_DATE: Ymd = { y: "", m: 0, d: 0 };

export function clean(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

export function has(s: string): boolean {
  return clean(s).length > 0;
}

function p(text: string): Part {
  return { text, italic: false };
}

function it(text: string): Part {
  return { text, italic: true };
}

function endsWithAny(s: string, chars: string): boolean {
  return s.length > 0 && chars.includes(s.slice(-1));
}

function endDot(s: string): string {
  const c = clean(s);
  if (c.length === 0) {
    return "";
  }
  return endsWithAny(c, ".?!") ? c : c + ".";
}

function tail(s: string): string {
  return endsWithAny(clean(s), ".?!") ? "" : ".";
}

function ordinal(n: number): string {
  const r100 = n % 100;
  if (r100 >= 11 && r100 <= 13) {
    return n + "th";
  }
  const r10 = n % 10;
  if (r10 === 1) {
    return n + "st";
  }
  if (r10 === 2) {
    return n + "nd";
  }
  if (r10 === 3) {
    return n + "rd";
  }
  return n + "th";
}

function editionCore(e: string): string {
  let s = clean(e);
  const low = s.toLowerCase();
  if (low.endsWith(" edition")) {
    s = s.slice(0, s.length - 8);
  } else if (low.endsWith(" ed.")) {
    s = s.slice(0, s.length - 4);
  } else if (low.endsWith(" ed")) {
    s = s.slice(0, s.length - 3);
  }
  s = clean(s);
  const allDigits = s.length > 0 && s.split("").every((ch) => ch >= "0" && ch <= "9");
  const core = allDigits ? ordinal(Number(s)) : s;
  return ["1st", "first"].includes(core.toLowerCase()) ? "" : core;
}

function isLeap(y: number): boolean {
  return y % 4 === 0 && y % 100 !== 0 ? true : y % 400 === 0;
}

function daysIn(m: number, y: number): number {
  if (m === 2) {
    return isLeap(y) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

function isYear(s: string): boolean {
  return /^\d{4}$/.test(clean(s));
}

function monthNum(s: string): number {
  const n = Number(clean(s));
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : 0;
}

function dateOf(s: Source): Ymd {
  const y = isYear(s.year) ? clean(s.year) : "";
  if (s.type !== "website" || y.length === 0) {
    return { y, m: 0, d: 0 };
  }
  const m = monthNum(s.month);
  const dn = Number(clean(s.day));
  const d = m > 0 && Number.isInteger(dn) && dn >= 1 && dn <= daysIn(m, Number(y)) ? dn : 0;
  return { y, m, d };
}

function accessedOf(s: Source): Ymd {
  const parts = clean(s.accessed).split("-");
  if (parts.length !== 3) {
    return NO_DATE;
  }
  const y = parts[0] ?? "";
  const m = Number(parts[1] ?? "");
  const d = Number(parts[2] ?? "");
  const ok =
    /^\d{4}$/.test(y) &&
    Number.isInteger(m) &&
    m >= 1 &&
    m <= 12 &&
    Number.isInteger(d) &&
    d >= 1 &&
    d <= daysIn(m, Number(y));
  return ok ? { y, m, d } : NO_DATE;
}

function usLong(x: Ymd): string {
  if (x.y.length === 0) {
    return "";
  }
  if (x.m === 0) {
    return x.y;
  }
  const mn = MONTHS_FULL[x.m - 1] ?? "";
  return x.d > 0 ? `${mn} ${x.d}, ${x.y}` : `${mn} ${x.y}`;
}

function dmyLong(x: Ymd): string {
  if (x.y.length === 0) {
    return "";
  }
  if (x.m === 0) {
    return x.y;
  }
  const mn = MONTHS_FULL[x.m - 1] ?? "";
  return x.d > 0 ? `${x.d} ${mn} ${x.y}` : `${mn} ${x.y}`;
}

function mlaDate(x: Ymd): string {
  if (x.y.length === 0) {
    return "";
  }
  if (x.m === 0) {
    return x.y;
  }
  const mn = MONTHS_MLA[x.m - 1] ?? "";
  return x.d > 0 ? `${x.d} ${mn} ${x.y}` : `${mn} ${x.y}`;
}

function apaDate(x: Ymd): string {
  if (x.y.length === 0) {
    return "n.d.";
  }
  if (x.m === 0) {
    return x.y;
  }
  const mn = MONTHS_FULL[x.m - 1] ?? "";
  return x.d > 0 ? `${x.y}, ${mn} ${x.d}` : `${x.y}, ${mn}`;
}

export function todayIso(): string {
  const now = new Date();
  const m = String(now.getMonth() + 1);
  const d = String(now.getDate());
  return now.getFullYear() + "-" + (m.length < 2 ? "0" + m : m) + "-" + (d.length < 2 ? "0" + d : d);
}

function dashed(pages: string): string {
  return clean(pages).split("-").join("\u2013");
}

function pageLabel(pages: string): string {
  const pg = dashed(pages);
  const isRange = ["\u2013", ","].some((c) => pg.includes(c));
  return (isRange ? "pp. " : "p. ") + pg;
}

function doiLink(doi: string): string {
  let d = clean(doi);
  const low = d.toLowerCase();
  const prefixes: string[] = [
    "https://doi.org/",
    "http://doi.org/",
    "https://dx.doi.org/",
    "http://dx.doi.org/",
    "doi:",
  ];
  for (const pre of prefixes) {
    if (low.startsWith(pre)) {
      d = clean(d.slice(pre.length));
      break;
    }
  }
  return d.length > 0 ? "https://doi.org/" + d : "";
}

function linkOf(s: Source): string {
  const d = doiLink(s.doi);
  return d.length > 0 ? d : clean(s.url);
}

function stripProtocol(u: string): string {
  const c = clean(u);
  const low = c.toLowerCase();
  if (low.startsWith("https://")) {
    return c.slice(8);
  }
  if (low.startsWith("http://")) {
    return c.slice(7);
  }
  return c;
}

function mlaLink(s: Source): string {
  const d = doiLink(s.doi);
  return d.length > 0 ? d : stripProtocol(s.url);
}

function initials(first: string): string {
  const tokens = clean(first.split(".").join(". "))
    .split(" ")
    .filter((t) => t.length > 0);
  return tokens
    .map((t) =>
      t
        .split("-")
        .filter((x) => x.length > 0)
        .map((x) => x.charAt(0).toUpperCase() + ".")
        .join("-"),
    )
    .join(" ");
}

function lastOf(a: Person): string {
  return has(a.last) ? clean(a.last) : clean(a.first);
}

function inverted(a: Person): string {
  return has(a.last) && has(a.first) ? `${clean(a.last)}, ${clean(a.first)}` : lastOf(a);
}

function plainName(a: Person): string {
  return clean(`${a.first} ${a.last}`);
}

function realAuthors(s: Source): Person[] {
  return s.authors.filter((a) => (has(a.first) ? true : has(a.last)));
}

function lastNames(s: Source): string[] {
  return realAuthors(s).map((a) => lastOf(a));
}

function initialName(a: Person): string {
  return has(a.last) && has(a.first) ? `${clean(a.last)}, ${initials(a.first)}` : lastOf(a);
}

function apaAuthors(s: Source): string {
  if (has(s.org)) {
    return clean(s.org);
  }
  const names = realAuthors(s).map((a) => initialName(a));
  if (names.length === 0) {
    return "";
  }
  if (names.length === 1) {
    return names[0] ?? "";
  }
  return names.slice(0, -1).join(", ") + ", & " + (names[names.length - 1] ?? "");
}

function mlaAuthors(s: Source): string {
  if (has(s.org)) {
    return clean(s.org);
  }
  const list = realAuthors(s);
  const a = list[0];
  const b = list[1];
  if (!a) {
    return "";
  }
  if (list.length === 1) {
    return inverted(a);
  }
  if (list.length === 2 && b) {
    return `${inverted(a)}, and ${plainName(b)}`;
  }
  return `${inverted(a)}, et al.`;
}

function chicagoAuthors(s: Source): string {
  if (has(s.org)) {
    return clean(s.org);
  }
  const list = realAuthors(s);
  if (list.length === 0) {
    return "";
  }
  const names = list.map((a, i) => (i === 0 ? inverted(a) : plainName(a)));
  if (names.length === 1) {
    return names[0] ?? "";
  }
  return names.slice(0, -1).join(", ") + ", and " + (names[names.length - 1] ?? "");
}

function harvardAuthors(s: Source): string {
  if (has(s.org)) {
    return clean(s.org);
  }
  const names = realAuthors(s).map((a) => initialName(a));
  if (names.length === 0) {
    return "";
  }
  if (names.length === 1) {
    return names[0] ?? "";
  }
  return names.slice(0, -1).join(", ") + " and " + (names[names.length - 1] ?? "");
}

export function sentenceCase(title: string): string {
  const words = clean(title).split(" ");
  let afterColon = true;
  return words
    .map((w) => {
      const isAcronym = w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase();
      let out = isAcronym ? w : w.toLowerCase();
      if (afterColon && !isAcronym) {
        out = out.charAt(0).toUpperCase() + out.slice(1);
      }
      afterColon = w.endsWith(":");
      return out;
    })
    .join(" ");
}

export function titleCase(title: string): string {
  const words = clean(title).split(" ");
  return words
    .map((w, i) => {
      const isAcronym = w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase();
      if (isAcronym) {
        return w;
      }
      const lower = w.toLowerCase();
      const prev = i > 0 ? (words[i - 1] ?? "") : "";
      const force = i === 0 ? true : i === words.length - 1 ? true : prev.endsWith(":");
      if (!force && SMALL_WORDS.includes(lower)) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function shortTitle(title: string): string {
  const words = clean(title)
    .split(" ")
    .filter((w) => w.length > 0)
    .slice(0, 4);
  while (words.length > 1 && STOP_WORDS.includes((words[words.length - 1] ?? "").toLowerCase())) {
    words.pop();
  }
  let out = words.join(" ");
  while (out.length > 0 && ".,:;".includes(out.slice(-1))) {
    out = out.slice(0, -1);
  }
  return out;
}

function finish(parts: Parts): Parts {
  const merged: Parts = [];
  parts.forEach((x) => {
    if (x.text.length === 0) {
      return;
    }
    const last = merged[merged.length - 1];
    if (last && last.italic === x.italic) {
      last.text = last.text + x.text;
    } else {
      merged.push({ text: x.text, italic: x.italic });
    }
  });
  merged.forEach((x) => {
    let t = x.text;
    while (t.includes("  ")) {
      t = t.split("  ").join(" ");
    }
    x.text = t;
  });
  const first = merged[0];
  if (first) {
    first.text = first.text.trimStart();
  }
  const end = merged[merged.length - 1];
  if (end) {
    end.text = end.text.trimEnd();
  }
  return merged.filter((x) => x.text.length > 0);
}

function joinItems(items: Parts[], sep: string): Parts {
  const out: Parts = [];
  items.forEach((item, i) => {
    if (i > 0) {
      out.push(p(sep));
    }
    item.forEach((x) => out.push(x));
  });
  return out;
}

function apaReference(s: Source): Parts {
  const out: Parts = [];
  const names = apaAuthors(s);
  const t = clean(s.title);
  const dateText = "(" + apaDate(dateOf(s)) + "). ";
  const lead = has(names);
  const ed = editionCore(s.edition);
  if (lead) {
    out.push(p(endDot(names) + " " + dateText));
  }
  if (s.type === "article") {
    out.push(p(t + tail(t) + " "));
  } else if (s.type === "book") {
    out.push(it(t));
    out.push(p(ed.length > 0 ? " (" + ed + " ed.). " : tail(t) + " "));
  } else {
    out.push(it(t));
    out.push(p(tail(t) + " "));
  }
  if (!lead) {
    out.push(p(dateText));
  }
  if (s.type === "website") {
    const bits: string[] = [];
    const site = clean(s.site);
    if (has(site) && site.toLowerCase() !== names.toLowerCase()) {
      bits.push(endDot(site));
    }
    const link = linkOf(s);
    const acc = usLong(accessedOf(s));
    if (has(link)) {
      bits.push(acc.length > 0 ? `Retrieved ${acc}, from ${link}` : link);
    }
    out.push(p(bits.join(" ")));
  } else if (s.type === "book") {
    out.push(p(endDot(s.publisher)));
  } else {
    const jt = clean(s.journal);
    const vol = clean(s.volume);
    const iss = clean(s.issue);
    const pg = dashed(s.pages);
    if (has(jt)) {
      out.push(it(has(vol) ? `${jt}, ${vol}` : jt));
    }
    let after = "";
    if (has(iss)) {
      after = after + "(" + iss + ")";
    }
    if (has(pg)) {
      after = after + (has(jt) ? ", " : "") + pg;
    }
    if (has(jt) ? true : after.length > 0) {
      out.push(p(after + ". "));
    }
    out.push(p(linkOf(s)));
  }
  return finish(out);
}

function mlaReference(s: Source): Parts {
  const out: Parts = [];
  const names = mlaAuthors(s);
  const t = clean(s.title);
  const dt = dateOf(s);
  if (has(names)) {
    out.push(p(endDot(names) + " "));
  }
  if (s.type === "book") {
    out.push(it(t));
    out.push(p(tail(t) + " "));
  } else {
    out.push(p("\u201C" + t + tail(t) + "\u201D "));
  }
  const items: Parts[] = [];
  const mdate = mlaDate(dt);
  if (s.type === "website") {
    const site = clean(s.site);
    const pub = clean(s.publisher);
    const u = stripProtocol(s.url);
    if (has(site)) {
      items.push([it(site)]);
    }
    if (has(pub) && pub.toLowerCase() !== site.toLowerCase()) {
      items.push([p(pub)]);
    }
    if (has(mdate)) {
      items.push([p(mdate)]);
    }
    if (has(u)) {
      items.push([p(u)]);
    }
  } else if (s.type === "book") {
    const ed = editionCore(s.edition);
    const pub = clean(s.publisher);
    if (has(ed)) {
      items.push([p(ed + " ed.")]);
    }
    if (has(pub)) {
      items.push([p(pub)]);
    }
    if (has(mdate)) {
      items.push([p(mdate)]);
    }
  } else {
    const jt = clean(s.journal);
    const vol = clean(s.volume);
    const iss = clean(s.issue);
    const link = mlaLink(s);
    if (has(jt)) {
      items.push([it(jt)]);
    }
    if (has(vol)) {
      items.push([p("vol. " + vol)]);
    }
    if (has(iss)) {
      items.push([p("no. " + iss)]);
    }
    if (has(mdate)) {
      items.push([p(mdate)]);
    }
    if (has(s.pages)) {
      items.push([p(pageLabel(s.pages))]);
    }
    if (has(link)) {
      items.push([p(link)]);
    }
  }
  joinItems(items, ", ").forEach((x) => out.push(x));
  if (items.length > 0) {
    out.push(p("."));
  }
  if (s.type === "website") {
    const acc = mlaDate(accessedOf(s));
    if (has(acc)) {
      out.push(p(" Accessed " + acc + "."));
    }
  }
  return finish(out);
}

function chicagoReference(s: Source): Parts {
  const out: Parts = [];
  const names = chicagoAuthors(s);
  const t = clean(s.title);
  const dt = dateOf(s);
  if (has(names)) {
    out.push(p(endDot(names) + " "));
  }
  if (s.type === "book") {
    out.push(it(t));
    out.push(p(tail(t) + " "));
    const ed = editionCore(s.edition);
    if (has(ed)) {
      out.push(p(ed + " ed. "));
    }
    const pub = clean(s.publisher);
    const place = clean(s.place);
    let line = "";
    if (has(place)) {
      line = line + place + (has(pub) ? ": " : "");
    }
    line = line + pub;
    if (dt.y.length > 0) {
      line = line + (line.length > 0 ? ", " : "") + dt.y;
    }
    out.push(p(endDot(line)));
  } else if (s.type === "website") {
    out.push(p("\u201C" + t + tail(t) + "\u201D "));
    const site = clean(s.site);
    const d = usLong(dt);
    const u = clean(s.url);
    const acc = usLong(accessedOf(s));
    if (has(site)) {
      out.push(p(endDot(site) + " "));
    }
    if (has(d)) {
      out.push(p(endDot(d) + " "));
    }
    if (has(u)) {
      out.push(p(endDot(u) + " "));
    }
    if (has(acc)) {
      out.push(p("Accessed " + acc + "."));
    }
  } else {
    out.push(p("\u201C" + t + tail(t) + "\u201D "));
    const jt = clean(s.journal);
    const vol = clean(s.volume);
    const iss = clean(s.issue);
    if (has(jt)) {
      out.push(it(jt));
    }
    let after = "";
    if (has(vol)) {
      after = after + " " + vol;
    }
    if (has(iss)) {
      after = after + (has(vol) ? ", no. " : " no. ") + iss;
    }
    if (dt.y.length > 0) {
      after = after + " (" + dt.y + ")";
    }
    if (has(s.pages)) {
      after = after + ": " + dashed(s.pages);
    }
    out.push(p(after + ". "));
    out.push(p(endDot(linkOf(s))));
  }
  return finish(out);
}

function harvardReference(s: Source): Parts {
  const out: Parts = [];
  const t = clean(s.title);
  const dt = dateOf(s);
  const yr = dt.y.length > 0 ? dt.y : "no date";
  const isArticle = s.type === "article";
  let lead = harvardAuthors(s);
  if (!has(lead) && s.type === "website" && has(s.site)) {
    lead = clean(s.site);
  }
  const titlePart: Part = isArticle ? p("\u2018" + t + "\u2019") : it(t);
  if (has(lead)) {
    out.push(p(lead + " (" + yr + ") "));
    out.push(titlePart);
    out.push(p(isArticle ? ", " : tail(t) + " "));
  } else {
    out.push(titlePart);
    out.push(p(" (" + yr + ") "));
  }
  if (s.type === "website") {
    const u = clean(s.url);
    const acc = dmyLong(accessedOf(s));
    let line = "";
    if (has(u)) {
      line = "Available at: " + u;
    }
    if (has(acc)) {
      line = line + (line.length > 0 ? " " : "") + "(Accessed: " + acc + ")";
    }
    out.push(p(line.length > 0 ? line + "." : ""));
  } else if (s.type === "book") {
    const ed = editionCore(s.edition);
    const pub = clean(s.publisher);
    const place = clean(s.place);
    if (has(ed)) {
      out.push(p(ed + " edn. "));
    }
    let line = "";
    if (has(place)) {
      line = line + place + (has(pub) ? ": " : "");
    }
    line = line + pub;
    out.push(p(endDot(line)));
  } else {
    const jt = clean(s.journal);
    const vol = clean(s.volume);
    const iss = clean(s.issue);
    if (has(jt)) {
      out.push(it(jt));
    }
    const bits: string[] = [];
    if (has(vol)) {
      bits.push(has(iss) ? `${vol}(${iss})` : vol);
    } else if (has(iss)) {
      bits.push(`(${iss})`);
    }
    if (has(s.pages)) {
      bits.push(pageLabel(s.pages));
    }
    out.push(p((bits.length > 0 ? (has(jt) ? ", " : "") + bits.join(", ") : "") + "."));
    const link = linkOf(s);
    if (has(link)) {
      out.push(p(" Available at: " + link + "."));
    }
  }
  return finish(out);
}

function apaInText(s: Source): Parts {
  const y = dateOf(s).y;
  const yr = y.length > 0 ? y : "n.d.";
  const ln = lastNames(s);
  let who = "";
  if (has(s.org)) {
    who = clean(s.org);
  } else if (ln.length === 1) {
    who = ln[0] ?? "";
  } else if (ln.length === 2) {
    who = `${ln[0] ?? ""} & ${ln[1] ?? ""}`;
  } else if (ln.length > 2) {
    who = `${ln[0] ?? ""} et al.`;
  }
  if (who.length > 0) {
    return finish([p(`(${who}, ${yr})`)]);
  }
  const short = titleCase(shortTitle(s.title));
  if (s.type === "book") {
    return finish([p("("), it(short), p(`, ${yr})`)]);
  }
  return finish([p(`(\u201C${short},\u201D ${yr})`)]);
}

function mlaInText(s: Source): Parts {
  const ln = lastNames(s);
  let who = "";
  if (has(s.org)) {
    who = clean(s.org);
  } else if (ln.length === 1) {
    who = ln[0] ?? "";
  } else if (ln.length === 2) {
    who = `${ln[0] ?? ""} and ${ln[1] ?? ""}`;
  } else if (ln.length > 2) {
    who = `${ln[0] ?? ""} et al.`;
  }
  if (who.length > 0) {
    return finish([p(`(${who})`)]);
  }
  const short = shortTitle(s.title);
  if (s.type === "book") {
    return finish([p("("), it(short), p(")")]);
  }
  return finish([p(`(\u201C${short}\u201D)`)]);
}

function chicagoShort(s: Source): Parts {
  const ln = lastNames(s);
  let who = "";
  if (has(s.org)) {
    who = clean(s.org);
  } else if (ln.length === 1) {
    who = ln[0] ?? "";
  } else if (ln.length === 2) {
    who = `${ln[0] ?? ""} and ${ln[1] ?? ""}`;
  } else if (ln.length === 3) {
    who = `${ln[0] ?? ""}, ${ln[1] ?? ""}, and ${ln[2] ?? ""}`;
  } else if (ln.length > 3) {
    who = `${ln[0] ?? ""} et al.`;
  }
  const short = shortTitle(s.title);
  const out: Parts = [];
  if (who.length > 0) {
    out.push(p(who + ", "));
  }
  if (s.type === "book") {
    out.push(it(short));
    out.push(p("."));
  } else {
    out.push(p(`\u201C${short}.\u201D`));
  }
  return finish(out);
}

function harvardInText(s: Source): Parts {
  const y = dateOf(s).y;
  const yr = y.length > 0 ? y : "no date";
  const ln = lastNames(s);
  let who = "";
  if (has(s.org)) {
    who = clean(s.org);
  } else if (ln.length === 1) {
    who = ln[0] ?? "";
  } else if (ln.length === 2) {
    who = `${ln[0] ?? ""} and ${ln[1] ?? ""}`;
  } else if (ln.length === 3) {
    who = `${ln[0] ?? ""}, ${ln[1] ?? ""} and ${ln[2] ?? ""}`;
  } else if (ln.length > 3) {
    who = `${ln[0] ?? ""} et al.`;
  }
  if (who.length === 0 && s.type === "website" && has(s.site)) {
    who = clean(s.site);
  }
  if (who.length > 0) {
    return finish([p(`(${who}, ${yr})`)]);
  }
  const short = shortTitle(s.title);
  if (s.type === "article") {
    return finish([p(`(\u2018${short}\u2019, ${yr})`)]);
  }
  return finish([p("("), it(short), p(`, ${yr})`)]);
}

export function formatReference(s: Source, style: string): Parts {
  if (style === "mla") {
    return mlaReference(s);
  }
  if (style === "chicago") {
    return chicagoReference(s);
  }
  if (style === "harvard") {
    return harvardReference(s);
  }
  return apaReference(s);
}

export function formatInText(s: Source, style: string): Parts {
  if (style === "mla") {
    return mlaInText(s);
  }
  if (style === "chicago") {
    return chicagoShort(s);
  }
  if (style === "harvard") {
    return harvardInText(s);
  }
  return apaInText(s);
}

export function partsToText(parts: Parts): string {
  return parts.map((x) => x.text).join("");
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function partsToHtml(parts: Parts): string {
  return parts
    .map((x) => (x.italic ? "<i>" + escapeHtml(x.text) + "</i>" : escapeHtml(x.text)))
    .join("");
}

export function styleHeading(style: string): string {
  if (style === "mla") {
    return "Works Cited";
  }
  if (style === "chicago") {
    return "Bibliography";
  }
  if (style === "harvard") {
    return "Reference list";
  }
  return "References";
}

export function isBlank(s: Source): boolean {
  return !has(s.title) && !has(s.org) && realAuthors(s).length === 0;
}

function sortKey(s: Source): string {
  let k = "";
  if (has(s.org)) {
    k = clean(s.org);
  } else if (realAuthors(s).length > 0) {
    k = realAuthors(s)
      .map((a) => lastOf(a) + " " + clean(a.first))
      .join(" ");
  } else {
    k = clean(s.title);
  }
  k = k.toLowerCase();
  const articles: string[] = ["the ", "a ", "an "];
  for (const a of articles) {
    if (k.startsWith(a)) {
      k = k.slice(a.length);
      break;
    }
  }
  return k;
}

export function sortSources(list: Source[]): Source[] {
  return list.slice().sort((a, b) => {
    const c = sortKey(a).localeCompare(sortKey(b));
    if (c !== 0) {
      return c;
    }
    return clean(a.year).localeCompare(clean(b.year));
  });
}

export function listToText(list: Source[], style: string, sort: boolean): string {
  if (list.length === 0) {
    return "";
  }
  const items = sort ? sortSources(list) : list;
  const lines = items.map((s) => partsToText(formatReference(s, style)));
  return styleHeading(style) + "\n\n" + lines.join("\n\n") + "\n";
}

export function listToHtml(list: Source[], style: string, sort: boolean, full: boolean): string {
  const items = sort ? sortSources(list) : list;
  const heading = styleHeading(style);
  const body = items
    .map(
      (s) =>
        `<p style="margin:0 0 1em 2em;text-indent:-2em">${partsToHtml(formatReference(s, style))}</p>`,
    )
    .join("\n");
  const inner = `<h1>${escapeHtml(heading)}</h1>\n${body}`;
  if (!full) {
    return inner;
  }
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${escapeHtml(heading)}</title>\n<style>body{font-family:Georgia,"Times New Roman",serif;max-width:42em;margin:2em auto;padding:0 1em;line-height:1.6}h1{font-size:1.4em}</style>\n</head>\n<body>\n${inner}\n</body>\n</html>\n`;
}

export function checkSource(s: Source, style: string): string[] {
  const w: string[] = [];
  if (!has(s.title)) {
    w.push("noTitle");
  }
  if (has(s.year) && !isYear(s.year)) {
    w.push("badYear");
  }
  if (s.type === "website") {
    if (has(s.day)) {
      const m = monthNum(s.month);
      if (m === 0) {
        w.push("dayNoMonth");
      } else {
        const dn = Number(clean(s.day));
        const y = isYear(s.year) ? Number(clean(s.year)) : 2024;
        if (!Number.isInteger(dn) || dn < 1 || dn > daysIn(m, y)) {
          w.push("badDay");
        }
      }
    }
    if (!has(s.site)) {
      w.push("noSite");
    }
    if (style === "harvard" && has(s.url) && !has(s.accessed)) {
      w.push("harvardAccessed");
    }
  }
  if (s.type === "article" && !has(s.journal)) {
    w.push("noJournal");
  }
  if (s.type === "book" && !has(s.publisher)) {
    w.push("noPublisher");
  }
  if (has(s.url)) {
    const u = clean(s.url).toLowerCase();
    if (!u.startsWith("http://") && !u.startsWith("https://")) {
      w.push("badUrl");
    }
  }
  if (s.authors.some((a) => has(a.first) && !has(a.last))) {
    w.push("lastMissing");
  }
  if (has(s.org) && realAuthors(s).length > 0) {
    w.push("orgOverrides");
  }
  return w;
}

export function emptySource(id: number, type: string): Source {
  return {
    id,
    type,
    authors: [{ first: "", last: "" }],
    org: "",
    title: "",
    site: "",
    publisher: "",
    place: "",
    edition: "",
    journal: "",
    volume: "",
    issue: "",
    pages: "",
    year: "",
    month: "",
    day: "",
    url: "",
    doi: "",
    accessed: "",
  };
}

export function exampleSource(id: number, type: string): Source {
  const base = emptySource(id, type);
  if (type === "book") {
    return {
      ...base,
      authors: [{ first: "Ahmed", last: "Khan" }],
      title: "Learning study skills",
      edition: "2",
      publisher: "Open Learning Press",
      place: "London",
      year: "2022",
    };
  }
  if (type === "article") {
    return {
      ...base,
      authors: [
        { first: "Sara", last: "Ali" },
        { first: "John", last: "Brown" },
      ],
      title: "Sleep and exam results in university students",
      journal: "Journal of Student Wellbeing",
      volume: "12",
      issue: "3",
      pages: "45-67",
      year: "2023",
      doi: "10.1234/jsw.2023.045",
    };
  }
  return {
    ...base,
    authors: [{ first: "Maria", last: "Lopez" }],
    title: "How to build a simple monthly budget",
    site: "Money Basics",
    year: "2024",
    month: "3",
    day: "5",
    url: "https://www.example.com/simple-budget",
  };
}

export function defaultDraft(): CitationDraft {
  return {
    style: "apa",
    source: emptySource(1, "website"),
    list: [],
    sort: true,
    nextId: 2,
  };
}

export function saveDraft(d: CitationDraft): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch {
    return;
  }
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

function objOf(v: unknown): { [key: string]: unknown } {
  return typeof v === "object" && v !== null ? (v as { [key: string]: unknown }) : {};
}

function cleanSource(raw: unknown, id: number): Source {
  const o = objOf(raw);
  const typeRaw = str(o.type, 20);
  const type = TYPE_IDS.includes(typeRaw) ? typeRaw : "website";
  const authorsRaw = Array.isArray(o.authors) ? o.authors : [];
  const authors: Person[] = authorsRaw.slice(0, MAX_AUTHORS).map((a: unknown) => {
    const ao = objOf(a);
    return { first: str(ao.first, FIELD_MAX), last: str(ao.last, FIELD_MAX) };
  });
  return {
    id,
    type,
    authors: authors.length > 0 ? authors : [{ first: "", last: "" }],
    org: str(o.org, FIELD_MAX),
    title: str(o.title, FIELD_MAX),
    site: str(o.site, FIELD_MAX),
    publisher: str(o.publisher, FIELD_MAX),
    place: str(o.place, FIELD_MAX),
    edition: str(o.edition, FIELD_MAX),
    journal: str(o.journal, FIELD_MAX),
    volume: str(o.volume, FIELD_MAX),
    issue: str(o.issue, FIELD_MAX),
    pages: str(o.pages, FIELD_MAX),
    year: str(o.year, FIELD_MAX),
    month: str(o.month, 4),
    day: str(o.day, 4),
    url: str(o.url, FIELD_MAX),
    doi: str(o.doi, FIELD_MAX),
    accessed: str(o.accessed, 12),
  };
}

export function loadDraft(): CitationDraft {
  const base = defaultDraft();
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (raw === null) {
      return base;
    }
    const data = objOf(JSON.parse(raw));
    const style = str(data.style, 20);
    const listRaw = Array.isArray(data.list) ? data.list : [];
    const list: Source[] = listRaw
      .slice(0, MAX_SOURCES)
      .map((x: unknown, i: number) => cleanSource(x, i + 2));
    return {
      style: STYLE_IDS.includes(style) ? style : "apa",
      source: cleanSource(data.source, 1),
      list,
      sort: data.sort !== false,
      nextId: list.length + 2,
    };
  } catch {
    return base;
  }
}
