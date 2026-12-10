export const MAX_ROWS = 500;
export const MAX_PASTE_CHARS = 200000;
export const MAX_FILE_BYTES = 1024 * 1024;
export const MAX_LABEL = 60;
export const MAX_NUMBER = 1000000000000;
export const BASE_IDS: string[] = ["followers", "reach", "views"];
export const NUMERIC_FIELDS: string[] = ["likes", "comments", "shares", "saves", "reach", "views"];

export const BASES = [
  { id: "followers", label: "Followers", hint: "Interactions divided by your follower count. The number most people quote." },
  { id: "reach", label: "Reach", hint: "Interactions divided by the people who saw each post. Usually higher than the followers rate." },
  { id: "views", label: "Views", hint: "Interactions divided by views, plays or impressions. A good fit for video." },
] as const;

export const UNITS = ["$", "€", "£", "Rs", "₹", "AED", "SAR"] as const;

export interface PostRow {
  id: string;
  label: string;
  likes: string;
  comments: string;
  shares: string;
  saves: string;
  reach: string;
  views: string;
}

export interface EngagementSettings {
  basis: string;
  countShares: boolean;
  countSaves: boolean;
  followers: string;
  unit: string;
}

export interface AdInputs {
  spend: string;
  impressions: string;
  clicks: string;
  conversions: string;
  revenue: string;
  margin: string;
}

export interface ForecastInputs {
  budget: string;
  cpm: string;
  ctr: string;
  convRate: string;
  value: string;
  margin: string;
}

export interface PostResult {
  id: string;
  label: string;
  ok: boolean;
  blank: boolean;
  reason: string;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  reach: number;
  views: number;
  interactions: number;
  base: number;
  rate: number;
}

export interface Summary {
  count: number;
  skipped: number;
  totalInteractions: number;
  totalBase: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalSaves: number;
  meanRate: number;
  weightedRate: number;
  medianRate: number;
  bestLabel: string;
  bestRate: number;
  worstLabel: string;
  worstRate: number;
  likeRate: number;
  commentRate: number;
  shareRate: number;
  saveRate: number;
  commentsPer100Likes: number;
}

export interface Band {
  label: string;
  note: string;
}

export interface AdResult {
  ok: boolean;
  message: string;
  notes: string[];
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  ctr: number;
  cpm: number;
  cpc: number;
  convRate: number;
  cpa: number;
  roas: number;
  roi: number;
  profit: number;
  breakEvenRoas: number;
  profitAfterCosts: number;
}

export interface ForecastResult {
  ok: boolean;
  message: string;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  cpc: number;
  cpa: number;
  roas: number;
  breakEvenCpa: number;
  breakEvenRoas: number;
  profitAfterCosts: number;
  verdict: string;
}

export interface ParsedRows {
  rows: PostRow[];
  notes: string[];
}

interface ColumnMap {
  [key: string]: number;
}

interface MarginRead {
  value: number;
  bad: boolean;
}

let idCounter = 0;

export function makeId() {
  idCounter += 1;
  return "p" + idCounter.toString(36) + Math.random().toString(36).slice(2, 7);
}

export function emptyRow(label?: string): PostRow {
  return { id: makeId(), label: label ?? "", likes: "", comments: "", shares: "", saves: "", reach: "", views: "" };
}

export function starterRows(): PostRow[] {
  return [emptyRow("Post 1"), emptyRow("Post 2"), emptyRow("Post 3")];
}

export function defaultSettings(): EngagementSettings {
  return { basis: "followers", countShares: true, countSaves: true, followers: "", unit: "$" };
}

export function defaultAds(): AdInputs {
  return { spend: "", impressions: "", clicks: "", conversions: "", revenue: "", margin: "" };
}

export function defaultForecast(): ForecastInputs {
  return { budget: "", cpm: "", ctr: "", convRate: "", value: "", margin: "" };
}

function exampleRow(label: string, likes: string, comments: string, shares: string, saves: string, reach: string, views: string): PostRow {
  return { id: makeId(), label, likes, comments, shares, saves, reach, views };
}

export function exampleRows(): PostRow[] {
  return [
    exampleRow("Reel: studio tour", "640", "38", "52", "91", "5400", "7900"),
    exampleRow("Carousel: 5 tips", "410", "27", "33", "160", "3100", "3600"),
    exampleRow("Photo: team lunch", "220", "9", "2", "5", "1900", "2100"),
    exampleRow("Reel: behind the scenes", "880", "61", "104", "120", "9100", "14200"),
    exampleRow("Quote post", "150", "4", "8", "22", "1500", "1700"),
    exampleRow("Giveaway post", "1250", "410", "90", "40", "8800", "9400"),
  ];
}

export function exampleAds(): AdInputs {
  return { spend: "500", impressions: "120000", clicks: "2400", conversions: "60", revenue: "3000", margin: "40" };
}

export function exampleForecast(): ForecastInputs {
  return { budget: "1000", cpm: "5", ctr: "1.5", convRate: "3", value: "40", margin: "50" };
}

export function parseCount(text: string): number {
  let t = String(text).trim().toLowerCase();
  t = t.replace(/,/g, "").replace(/\s+/g, "");
  if (t.endsWith("%")) t = t.slice(0, t.length - 1);
  if (t === "") return NaN;
  let mult = 1;
  const last = t.charAt(t.length - 1);
  if (last === "k") mult = 1000;
  else if (last === "m") mult = 1000000;
  else if (last === "b") mult = 1000000000;
  if (mult !== 1) t = t.slice(0, t.length - 1);
  const looksRight = /^\d+\.?\d*$/.test(t) ? true : /^\.\d+$/.test(t);
  if (!looksRight) return NaN;
  const value = Number(t) * mult;
  if (!Number.isFinite(value)) return NaN;
  if (value > MAX_NUMBER) return NaN;
  return value;
}

function numOrZero(text: string): number {
  const t = String(text).trim();
  return t === "" ? 0 : parseCount(t);
}

function readMargin(text: string): MarginRead {
  const t = String(text).trim();
  if (t === "") return { value: NaN, bad: false };
  const value = parseCount(t);
  if (Number.isNaN(value)) return { value: NaN, bad: true };
  if (value <= 0) return { value: NaN, bad: true };
  if (value > 100) return { value: NaN, bad: true };
  return { value, bad: false };
}

export function fmt(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export function fmtPct(value: number): string {
  return Number.isFinite(value) ? fmt(value, 2) + "%" : "—";
}

export function fmtX(value: number): string {
  return Number.isFinite(value) ? fmt(value, 2) + "x" : "—";
}

export function fmtMoney(unit: string, value: number): string {
  if (!Number.isFinite(value)) return "—";
  const prefix = unit.length > 1 ? unit + " " : unit;
  const sign = value < 0 ? "-" : "";
  return sign + prefix + fmt(Math.abs(value), 2);
}

function ratio(top: number, bottom: number): number {
  return bottom > 0 ? top / bottom : NaN;
}

export function isBlankRow(row: PostRow): boolean {
  return [row.likes, row.comments, row.shares, row.saves, row.reach, row.views].every((v) => v.trim() === "");
}

export function baseLabel(basis: string): string {
  if (basis === "reach") return "the reach of each post";
  if (basis === "views") return "the views of each post";
  return "your follower count";
}

export function computePost(row: PostRow, settings: EngagementSettings): PostResult {
  const out: PostResult = {
    id: row.id,
    label: row.label,
    ok: false,
    blank: false,
    reason: "",
    likes: 0,
    comments: 0,
    shares: 0,
    saves: 0,
    reach: 0,
    views: 0,
    interactions: 0,
    base: 0,
    rate: 0,
  };
  if (isBlankRow(row)) {
    out.blank = true;
    out.reason = "Empty row";
    return out;
  }
  const likes = numOrZero(row.likes);
  const comments = numOrZero(row.comments);
  const shares = numOrZero(row.shares);
  const saves = numOrZero(row.saves);
  const reach = numOrZero(row.reach);
  const views = numOrZero(row.views);
  const anyBad = [likes, comments, shares, saves, reach, views].some((n) => Number.isNaN(n));
  if (anyBad) {
    out.reason = "A number in this row is not valid. Use digits, or short forms like 1.2k.";
    return out;
  }
  out.likes = likes;
  out.comments = comments;
  out.shares = shares;
  out.saves = saves;
  out.reach = reach;
  out.views = views;
  let base = 0;
  let missing = "";
  if (settings.basis === "reach") {
    base = reach;
    missing = "Add the reach number for this post.";
  } else if (settings.basis === "views") {
    base = views;
    missing = "Add the views number for this post.";
  } else {
    base = numOrZero(settings.followers);
    missing = "Add your follower count above.";
    if (Number.isNaN(base)) {
      out.reason = "The follower count is not a valid number.";
      return out;
    }
  }
  if (!(base > 0)) {
    out.reason = missing;
    return out;
  }
  out.base = base;
  out.interactions = likes + comments + (settings.countShares ? shares : 0) + (settings.countSaves ? saves : 0);
  out.rate = (out.interactions / base) * 100;
  out.ok = true;
  return out;
}

export function summarise(results: PostResult[]): Summary {
  const good = results.filter((r) => r.ok);
  const skipped = results.filter((r) => !r.ok && !r.blank).length;
  const s: Summary = {
    count: good.length,
    skipped,
    totalInteractions: 0,
    totalBase: 0,
    totalLikes: 0,
    totalComments: 0,
    totalShares: 0,
    totalSaves: 0,
    meanRate: NaN,
    weightedRate: NaN,
    medianRate: NaN,
    bestLabel: "",
    bestRate: NaN,
    worstLabel: "",
    worstRate: NaN,
    likeRate: NaN,
    commentRate: NaN,
    shareRate: NaN,
    saveRate: NaN,
    commentsPer100Likes: NaN,
  };
  if (good.length === 0) return s;
  let rateSum = 0;
  let bestAt = 0;
  let worstAt = 0;
  good.forEach((r, i) => {
    s.totalInteractions += r.interactions;
    s.totalBase += r.base;
    s.totalLikes += r.likes;
    s.totalComments += r.comments;
    s.totalShares += r.shares;
    s.totalSaves += r.saves;
    rateSum += r.rate;
    const best = good[bestAt];
    const worst = good[worstAt];
    if (best && r.rate > best.rate) bestAt = i;
    if (worst && r.rate < worst.rate) worstAt = i;
  });
  s.meanRate = rateSum / good.length;
  s.weightedRate = (s.totalInteractions / s.totalBase) * 100;
  const sorted = good.map((r) => r.rate).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  s.medianRate = sorted.length % 2 === 1 ? (sorted[mid] ?? 0) : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
  const bestRow = good[bestAt];
  const worstRow = good[worstAt];
  if (bestRow) {
    s.bestLabel = bestRow.label;
    s.bestRate = bestRow.rate;
  }
  if (worstRow) {
    s.worstLabel = worstRow.label;
    s.worstRate = worstRow.rate;
  }
  s.likeRate = (s.totalLikes / s.totalBase) * 100;
  s.commentRate = (s.totalComments / s.totalBase) * 100;
  s.shareRate = (s.totalShares / s.totalBase) * 100;
  s.saveRate = (s.totalSaves / s.totalBase) * 100;
  s.commentsPer100Likes = ratio(s.totalComments, s.totalLikes) * 100;
  return s;
}

export function rateBand(rate: number, basis: string): Band {
  const labels = ["Very low", "Low", "Average", "Strong", "Very strong"];
  const cuts = basis === "followers" ? [0.5, 1, 3, 6] : [2, 5, 10, 20];
  let index = 0;
  cuts.forEach((cut) => {
    if (rate >= cut) index += 1;
  });
  const note =
    basis === "followers"
      ? "A rule of thumb for followers-based rates, not an official scale. Big accounts usually score lower than small ones."
      : "A rule of thumb for this kind of rate, not an official scale. Platforms count interactions in different ways.";
  return { label: labels[index] ?? "Average", note };
}

function cleanLabel(text: string): string {
  return text.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, MAX_LABEL);
}

function cleanCell(text: string): string {
  return text.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 20);
}

function detectDelimiter(line: string): string {
  const tabs = line.split("\t").length;
  const commas = line.split(",").length;
  const semis = line.split(";").length;
  if (tabs > 1 && tabs >= commas && tabs >= semis) return "\t";
  if (semis > commas) return ";";
  return ",";
}

function splitLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line.charAt(i);
    if (quoted) {
      if (ch === '"') {
        if (line.charAt(i + 1) === '"') {
          cur += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === delim) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

function fieldFor(cell: string): string {
  const c = cell.toLowerCase();
  if (c.includes("like")) return "likes";
  if (c.includes("comment")) return "comments";
  if (["share", "repost", "send", "forward"].some((w) => c.includes(w))) return "shares";
  if (["save", "bookmark"].some((w) => c.includes(w))) return "saves";
  if (c.includes("reach")) return "reach";
  if (["view", "impression", "play"].some((w) => c.includes(w))) return "views";
  if (["name", "title", "post", "caption", "label", "date", "content", "video"].some((w) => c.includes(w))) return "label";
  return "";
}

function positionalMap(firstCells: string[]): ColumnMap {
  const out: ColumnMap = {};
  const labelFirst = Number.isNaN(parseCount(firstCells[0] ?? ""));
  const start = labelFirst ? 1 : 0;
  if (labelFirst) out.label = 0;
  NUMERIC_FIELDS.forEach((f, i) => {
    out[f] = start + i;
  });
  return out;
}

export function parseRows(text: string): ParsedRows {
  const notes: string[] = [];
  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const lines = clean.split("\n").filter((l) => l.trim() !== "");
  if (lines.length === 0) {
    return { rows: [], notes: ["There was nothing to read."] };
  }
  const delim = detectDelimiter(lines[0] ?? "");
  const firstCells = splitLine(lines[0] ?? "", delim);
  const map: ColumnMap = {};
  firstCells.forEach((cell, index) => {
    const f = fieldFor(cell);
    if (f !== "" && map[f] === undefined) map[f] = index;
  });
  const hits = NUMERIC_FIELDS.filter((f) => map[f] !== undefined).length;
  const hasHeader = hits >= 2;
  const finalMap = hasHeader ? map : positionalMap(firstCells);
  const dataLines = hasHeader ? lines.slice(1) : lines;
  const rows: PostRow[] = [];
  let skippedEmpty = 0;
  let truncated = false;
  for (const line of dataLines) {
    if (rows.length >= MAX_ROWS) {
      truncated = true;
      break;
    }
    const cells = splitLine(line, delim);
    const get = (field: string): string => {
      const at = finalMap[field];
      return at === undefined ? "" : (cells[at] ?? "");
    };
    if (NUMERIC_FIELDS.every((f) => cleanCell(get(f)) === "")) {
      skippedEmpty += 1;
      continue;
    }
    const label = cleanLabel(get("label"));
    rows.push({
      id: makeId(),
      label: label === "" ? "Post " + (rows.length + 1) : label,
      likes: cleanCell(get("likes")),
      comments: cleanCell(get("comments")),
      shares: cleanCell(get("shares")),
      saves: cleanCell(get("saves")),
      reach: cleanCell(get("reach")),
      views: cleanCell(get("views")),
    });
  }
  if (hasHeader) {
    notes.push("Read the heading row and matched " + hits + " number columns.");
  } else {
    notes.push("No heading row found, so each line was read as: name (optional), likes, comments, shares, saves, reach, views.");
  }
  if (skippedEmpty > 0) notes.push(skippedEmpty + " lines without numbers were skipped.");
  if (truncated) notes.push("Only the first " + MAX_ROWS + " posts were kept.");
  if (rows.length === 0) notes.push("No rows with numbers were found.");
  return { rows, notes };
}

export function csvCell(value: string): string {
  let t = String(value);
  const first = t.charAt(0);
  if (first !== "" && "=+-@".includes(first)) t = "'" + t;
  if (/[",\r\n]/.test(t)) t = '"' + t.replace(/"/g, '""') + '"';
  return t;
}

function tableRows(results: PostResult[]): string[][] {
  const header = ["Post", "Likes", "Comments", "Shares", "Saves", "Reach", "Views", "Interactions counted", "Base", "Engagement rate %", "Note"];
  const body = results
    .filter((r) => !r.blank)
    .map((r) => [
      r.label,
      String(r.likes),
      String(r.comments),
      String(r.shares),
      String(r.saves),
      String(r.reach),
      String(r.views),
      r.ok ? String(r.interactions) : "",
      r.ok ? String(r.base) : "",
      r.ok ? r.rate.toFixed(2) : "",
      r.ok ? "" : r.reason,
    ]);
  return [header, ...body];
}

export function postsCsv(results: PostResult[]): string {
  const lines = tableRows(results).map((cells) => cells.map((c) => csvCell(c)).join(","));
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export function postsTsv(results: PostResult[]): string {
  return tableRows(results)
    .map((cells) => cells.map((c) => c.replace(/[\t\r\n]+/g, " ")).join("\t"))
    .join("\n");
}

export function postsText(settings: EngagementSettings, results: PostResult[], s: Summary): string {
  const lines: string[] = [];
  lines.push("Engagement report");
  lines.push(
    "Based on " +
      baseLabel(settings.basis) +
      ". Shares " +
      (settings.countShares ? "counted" : "not counted") +
      ", saves " +
      (settings.countSaves ? "counted" : "not counted") +
      "."
  );
  lines.push("");
  lines.push("Posts counted: " + fmt(s.count, 0));
  lines.push("Average engagement rate: " + fmtPct(s.meanRate));
  lines.push("Overall rate (all interactions divided by all of the base): " + fmtPct(s.weightedRate));
  lines.push("Median rate: " + fmtPct(s.medianRate));
  lines.push("Best post: " + s.bestLabel + " (" + fmtPct(s.bestRate) + ")");
  lines.push("Lowest post: " + s.worstLabel + " (" + fmtPct(s.worstRate) + ")");
  lines.push(
    "Like rate " +
      fmtPct(s.likeRate) +
      ", comment rate " +
      fmtPct(s.commentRate) +
      ", share rate " +
      fmtPct(s.shareRate) +
      ", save rate " +
      fmtPct(s.saveRate)
  );
  lines.push("");
  results
    .filter((r) => r.ok)
    .forEach((r) => {
      lines.push(r.label + ": " + fmtPct(r.rate) + " (" + fmt(r.interactions, 0) + " interactions on a base of " + fmt(r.base, 0) + ")");
    });
  return lines.join("\n");
}

function failedAd(message: string): AdResult {
  return {
    ok: false,
    message,
    notes: [],
    spend: 0,
    impressions: 0,
    clicks: 0,
    conversions: 0,
    revenue: 0,
    ctr: NaN,
    cpm: NaN,
    cpc: NaN,
    convRate: NaN,
    cpa: NaN,
    roas: NaN,
    roi: NaN,
    profit: NaN,
    breakEvenRoas: NaN,
    profitAfterCosts: NaN,
  };
}

export function computeAds(inp: AdInputs): AdResult {
  const spend = numOrZero(inp.spend);
  const impressions = numOrZero(inp.impressions);
  const clicks = numOrZero(inp.clicks);
  const conversions = numOrZero(inp.conversions);
  const revenue = numOrZero(inp.revenue);
  if (Number.isNaN(spend)) return failedAd("Ad spend is not a valid number. Use digits, with a dot for decimals.");
  if (Number.isNaN(impressions)) return failedAd("Impressions is not a valid number.");
  if (Number.isNaN(clicks)) return failedAd("Clicks is not a valid number.");
  if (Number.isNaN(conversions)) return failedAd("Sales or leads is not a valid number.");
  if (Number.isNaN(revenue)) return failedAd("Revenue is not a valid number.");
  if (!(spend > 0)) return failedAd("Enter your ad spend to see the results.");
  const margin = readMargin(inp.margin);
  if (margin.bad) return failedAd("Profit margin must be a number from 1 to 100.");
  const notes: string[] = [];
  if (clicks > impressions && impressions > 0) notes.push("Clicks are higher than impressions. Check those two numbers.");
  if (conversions > clicks && clicks > 0) notes.push("Sales or leads are higher than clicks. That can happen with view-through sales, otherwise check the numbers.");
  const hasMargin = Number.isFinite(margin.value);
  return {
    ok: true,
    message: "",
    notes,
    spend,
    impressions,
    clicks,
    conversions,
    revenue,
    ctr: ratio(clicks, impressions) * 100,
    cpm: ratio(spend, impressions) * 1000,
    cpc: ratio(spend, clicks),
    convRate: ratio(conversions, clicks) * 100,
    cpa: ratio(spend, conversions),
    roas: revenue / spend,
    roi: ((revenue - spend) / spend) * 100,
    profit: revenue - spend,
    breakEvenRoas: hasMargin ? 100 / margin.value : NaN,
    profitAfterCosts: hasMargin ? (revenue * margin.value) / 100 - spend : NaN,
  };
}

function failedForecast(message: string): ForecastResult {
  return {
    ok: false,
    message,
    impressions: NaN,
    clicks: NaN,
    conversions: NaN,
    revenue: NaN,
    cpc: NaN,
    cpa: NaN,
    roas: NaN,
    breakEvenCpa: NaN,
    breakEvenRoas: NaN,
    profitAfterCosts: NaN,
    verdict: "",
  };
}

export function computeForecast(inp: ForecastInputs): ForecastResult {
  const budget = numOrZero(inp.budget);
  const cpm = numOrZero(inp.cpm);
  const ctr = numOrZero(inp.ctr);
  const conv = numOrZero(inp.convRate);
  const value = numOrZero(inp.value);
  const anyBad = [budget, cpm, ctr, conv, value].some((n) => Number.isNaN(n));
  if (anyBad) return failedForecast("One of the numbers is not valid. Use digits, with a dot for decimals.");
  if (!(budget > 0)) return failedForecast("Enter your budget to see the forecast.");
  if (!(cpm > 0)) return failedForecast("Enter the cost of 1,000 views (CPM). It must be above zero.");
  if (ctr > 100) return failedForecast("Click rate cannot be above 100 percent.");
  if (conv > 100) return failedForecast("Sale rate cannot be above 100 percent.");
  const margin = readMargin(inp.margin);
  if (margin.bad) return failedForecast("Profit margin must be a number from 1 to 100.");
  const impressions = (budget / cpm) * 1000;
  const clicks = (impressions * ctr) / 100;
  const conversions = (clicks * conv) / 100;
  const revenue = conversions * value;
  const hasMargin = Number.isFinite(margin.value);
  const cpa = ratio(budget, conversions);
  const breakEvenCpa = hasMargin ? (value * margin.value) / 100 : NaN;
  let verdict = "";
  if (hasMargin && Number.isFinite(cpa) && Number.isFinite(breakEvenCpa)) {
    verdict =
      cpa <= breakEvenCpa
        ? "Each sale is expected to cost less than the profit it leaves, so this plan should pay for itself."
        : "Each sale is expected to cost more than the profit it leaves, so this plan would lose money. Try a lower cost per 1,000 views, a better click rate, or a higher price.";
  }
  return {
    ok: true,
    message: "",
    impressions,
    clicks,
    conversions,
    revenue,
    cpc: ratio(budget, clicks),
    cpa,
    roas: revenue / budget,
    breakEvenCpa,
    breakEvenRoas: hasMargin ? 100 / margin.value : NaN,
    profitAfterCosts: hasMargin ? (revenue * margin.value) / 100 - budget : NaN,
    verdict,
  };
}

export function adsText(unit: string, r: AdResult): string {
  if (!r.ok) return r.message;
  const lines: string[] = [];
  lines.push("Ad results");
  lines.push("Spend: " + fmtMoney(unit, r.spend));
  lines.push(
    "Impressions: " +
      fmt(r.impressions, 0) +
      ", clicks: " +
      fmt(r.clicks, 0) +
      ", sales or leads: " +
      fmt(r.conversions, 0) +
      ", revenue: " +
      fmtMoney(unit, r.revenue)
  );
  lines.push("");
  lines.push("CTR: " + fmtPct(r.ctr));
  lines.push("CPM: " + fmtMoney(unit, r.cpm));
  lines.push("CPC: " + fmtMoney(unit, r.cpc));
  lines.push("Sale rate: " + fmtPct(r.convRate));
  lines.push("Cost per sale or lead: " + fmtMoney(unit, r.cpa));
  lines.push("ROAS: " + fmtX(r.roas));
  lines.push("ROI: " + fmtPct(r.roi));
  lines.push("Profit before other costs: " + fmtMoney(unit, r.profit));
  if (Number.isFinite(r.breakEvenRoas)) {
    lines.push("Break-even ROAS: " + fmtX(r.breakEvenRoas));
    lines.push("Profit after product costs and ad spend: " + fmtMoney(unit, r.profitAfterCosts));
  }
  return lines.join("\n");
}

export function forecastText(unit: string, r: ForecastResult): string {
  if (!r.ok) return r.message;
  const lines: string[] = [];
  lines.push("Ad forecast (an estimate, not a promise)");
  lines.push("Expected impressions: " + fmt(r.impressions, 0));
  lines.push("Expected clicks: " + fmt(r.clicks, 0));
  lines.push("Expected sales or leads: " + fmt(r.conversions, 1));
  lines.push("Expected revenue: " + fmtMoney(unit, r.revenue));
  lines.push("Cost per click: " + fmtMoney(unit, r.cpc));
  lines.push("Cost per sale or lead: " + fmtMoney(unit, r.cpa));
  lines.push("ROAS: " + fmtX(r.roas));
  if (Number.isFinite(r.breakEvenCpa)) {
    lines.push("Break-even cost per sale: " + fmtMoney(unit, r.breakEvenCpa));
    lines.push("Break-even ROAS: " + fmtX(r.breakEvenRoas));
    lines.push("Profit after product costs and ad spend: " + fmtMoney(unit, r.profitAfterCosts));
  }
  if (r.verdict !== "") lines.push(r.verdict);
  return lines.join("\n");
}
