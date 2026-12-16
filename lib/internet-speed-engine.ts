export const TAB_KEYS: string[] = ["speed", "data", "typical"];
export const ACTIVITY_KEYS: string[] = [
  "browse",
  "music",
  "sd",
  "hd",
  "uhd",
  "call",
  "game",
  "backup",
];
export const TYPICAL_DOWN: number[] = [3, 0.3, 3, 5, 20, 3, 3, 1];
export const TYPICAL_UP: number[] = [0.5, 0, 0, 0, 0, 3, 1, 10];
export const TYPICAL_GB: number[] = [0.1, 0.15, 0.7, 1.5, 7, 1, 0.1, 4.5];
export const PLAN_SIZES: number[] = [10, 25, 50, 75, 100, 150, 200, 300, 500, 1000];

/* field name to [min, max] */
export const RANGES: Record<string, number[]> = {
  count: [0, 50],
  hours: [0, 24],
  down: [0, 10000],
  up: [0, 10000],
  gb: [0, 1000],
  headroom: [0, 500],
  eff: [10, 100],
  days: [1, 31],
  limit: [0, 1000000],
};

export interface Settings {
  tab: string;
  counts: string[];
  hours: string[];
  down: string[];
  up: string[];
  gb: string[];
  headroom: string;
  eff: string;
  days: string;
  limit: string;
}

function strList(nums: number[]): string[] {
  return nums.map((n) => String(n));
}

export function defaultSettings(): Settings {
  return {
    tab: "speed",
    counts: ["2", "0", "0", "1", "0", "0", "0", "0"],
    hours: ["2", "0", "0", "2", "0", "0", "0", "0"],
    down: strList(TYPICAL_DOWN),
    up: strList(TYPICAL_UP),
    gb: strList(TYPICAL_GB),
    headroom: "25",
    eff: "80",
    days: "30",
    limit: "",
  };
}

export function exampleSettings(tab: string): Settings {
  const d = defaultSettings();
  return {
    ...d,
    tab: tab === "typical" ? "speed" : tab,
    counts: ["3", "1", "0", "2", "1", "1", "1", "0"],
    hours: ["3", "2", "0", "2", "1", "1", "1", "0"],
    limit: "500",
  };
}

export function typicalSettings(s: Settings): Settings {
  const d = defaultSettings();
  return { ...s, down: d.down, up: d.up, gb: d.gb };
}

function cleanStr(x: unknown, fallback: string): string {
  if (typeof x === "string") return x.slice(0, 10);
  if (typeof x === "number") return String(x).slice(0, 10);
  return fallback;
}

function cleanList(x: unknown, fallback: string[]): string[] {
  if (!Array.isArray(x)) return fallback;
  if (x.length !== ACTIVITY_KEYS.length) return fallback;
  return x.map((v, i) => cleanStr(v, fallback[i] ?? ""));
}

export function mergeSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (typeof raw !== "object") return d;
  if (raw === null) return d;
  const r = raw as Record<string, unknown>;
  const tab =
    typeof r.tab === "string" && TAB_KEYS.indexOf(r.tab) >= 0 ? r.tab : d.tab;
  return {
    tab,
    counts: cleanList(r.counts, d.counts),
    hours: cleanList(r.hours, d.hours),
    down: cleanList(r.down, d.down),
    up: cleanList(r.up, d.up),
    gb: cleanList(r.gb, d.gb),
    headroom: cleanStr(r.headroom, d.headroom),
    eff: cleanStr(r.eff, d.eff),
    days: cleanStr(r.days, d.days),
    limit: cleanStr(r.limit, d.limit),
  };
}

export function setListItem(
  s: Settings,
  name: string,
  i: number,
  v: string,
): Settings {
  const pick = (a: string[]) => a.map((x, k) => (k === i ? v : x));
  if (name === "count") return { ...s, counts: pick(s.counts) };
  if (name === "hours") return { ...s, hours: pick(s.hours) };
  if (name === "down") return { ...s, down: pick(s.down) };
  if (name === "up") return { ...s, up: pick(s.up) };
  if (name === "gb") return { ...s, gb: pick(s.gb) };
  return s;
}

export function setScalar(s: Settings, name: string, v: string): Settings {
  if (name === "headroom") return { ...s, headroom: v };
  if (name === "eff") return { ...s, eff: v };
  if (name === "days") return { ...s, days: v };
  if (name === "limit") return { ...s, limit: v };
  return s;
}

export function encodeShare(s: Settings): string {
  const clean = (v: string) => v.replace(/[;,]/g, "");
  const list = (a: string[]) => a.map(clean).join(",");
  return [
    s.tab,
    list(s.counts),
    list(s.hours),
    list(s.down),
    list(s.up),
    list(s.gb),
    clean(s.headroom),
    clean(s.eff),
    clean(s.days),
    clean(s.limit),
  ].join(";");
}

export interface Decoded {
  ok: boolean;
  settings: Settings;
}

export function decodeShare(text: string): Decoded {
  const bad: Decoded = { ok: false, settings: defaultSettings() };
  const parts = text.split(";");
  if (parts.length !== 10) return bad;
  const lists: string[][] = [];
  for (let i = 1; i <= 5; i++) {
    const one = (parts[i] ?? "").split(",");
    if (one.length !== ACTIVITY_KEYS.length) return bad;
    lists.push(one);
  }
  const settings = mergeSettings({
    tab: parts[0] ?? "speed",
    counts: lists[0],
    hours: lists[1],
    down: lists[2],
    up: lists[3],
    gb: lists[4],
    headroom: parts[6] ?? "",
    eff: parts[7] ?? "",
    days: parts[8] ?? "",
    limit: parts[9] ?? "",
  });
  return { ok: true, settings };
}

export function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

export function fmtNum(n: number, dp: number): string {
  if (!isFinite(n)) return "0";
  const f = Math.pow(10, dp);
  return String(Math.round(n * f) / f);
}

export interface Field {
  state: string;
  v: number;
}

export function parseField(raw: string, min: number, max: number): Field {
  const s = raw.trim();
  if (s === "") return { state: "blank", v: 0 };
  if (s === ".") return { state: "bad", v: 0 };
  if (!/^\d*\.?\d*$/.test(s)) return { state: "bad", v: 0 };
  const n = Number(s);
  if (!isFinite(n)) return { state: "bad", v: 0 };
  if (n < min) return { state: "bad", v: 0 };
  if (n > max) return { state: "bad", v: 0 };
  return { state: "ok", v: n };
}

function val(raw: string): number {
  const p = parseField(raw, 0, 1000000);
  return p.state === "ok" ? p.v : 0;
}

function ceilClean(x: number): number {
  return Math.ceil(Math.round(x * 1000000) / 1000000);
}

export interface Bad {
  field: string;
  index: number;
}

export function findBad(s: Settings, tab: string): Bad[] {
  const out: Bad[] = [];
  const check = (field: string, raw: string, index: number) => {
    const r = RANGES[field] ?? [0, 0];
    const p = parseField(raw, r[0] ?? 0, r[1] ?? 0);
    let bad = p.state === "bad";
    if (field === "count") {
      if (p.state === "ok") {
        if (Math.floor(p.v) !== p.v) bad = true;
      }
    }
    if (p.state === "blank") {
      if (field === "eff") bad = true;
      if (field === "days") bad = true;
    }
    if (bad) out.push({ field, index });
  };
  for (let i = 0; i < ACTIVITY_KEYS.length; i++) {
    if (tab !== "typical") check("count", s.counts[i] ?? "", i);
    if (tab === "data") check("hours", s.hours[i] ?? "", i);
    if (tab !== "data") check("down", s.down[i] ?? "", i);
    if (tab !== "data") check("up", s.up[i] ?? "", i);
    if (tab !== "speed") check("gb", s.gb[i] ?? "", i);
  }
  if (tab === "speed") {
    check("headroom", s.headroom, -1);
    check("eff", s.eff, -1);
  }
  if (tab === "data") {
    check("days", s.days, -1);
    check("limit", s.limit, -1);
  }
  return out;
}

export interface NeedsRow {
  key: string;
  count: number;
  down: number;
  up: number;
}

export interface Needs {
  ok: boolean;
  empty: boolean;
  bad: Bad[];
  rows: NeedsRow[];
  downPeak: number;
  upPeak: number;
  downRec: number;
  upRec: number;
  downAdv: number;
  upAdv: number;
  plan: number;
  planOver: boolean;
}

const EMPTY_NEEDS: Needs = {
  ok: false,
  empty: false,
  bad: [],
  rows: [],
  downPeak: 0,
  upPeak: 0,
  downRec: 0,
  upRec: 0,
  downAdv: 0,
  upAdv: 0,
  plan: 0,
  planOver: false,
};

export function computeNeeds(s: Settings): Needs {
  const bad = findBad(s, "speed");
  if (bad.length > 0) return { ...EMPTY_NEEDS, bad };
  const headroom = val(s.headroom);
  const eff = parseField(s.eff, 10, 100).v;
  const rows: NeedsRow[] = [];
  let downPeak = 0;
  let upPeak = 0;
  for (let i = 0; i < ACTIVITY_KEYS.length; i++) {
    const count = val(s.counts[i] ?? "");
    if (count <= 0) continue;
    const down = count * val(s.down[i] ?? "");
    const up = count * val(s.up[i] ?? "");
    rows.push({ key: ACTIVITY_KEYS[i] ?? "", count, down, up });
    downPeak += down;
    upPeak += up;
  }
  if (rows.length === 0) return { ...EMPTY_NEEDS, ok: true, empty: true };
  const downExact = downPeak * (1 + headroom / 100);
  const upExact = upPeak * (1 + headroom / 100);
  const share = eff / 100;
  const downAdv = ceilClean(downExact / share);
  const upAdv = ceilClean(upExact / share);
  let plan = 0;
  for (const p of PLAN_SIZES) {
    if (p >= downAdv) {
      plan = p;
      break;
    }
  }
  return {
    ok: true,
    empty: false,
    bad: [],
    rows,
    downPeak,
    upPeak,
    downRec: ceilClean(downExact),
    upRec: ceilClean(upExact),
    downAdv,
    upAdv,
    plan,
    planOver: plan === 0 && downAdv > 0,
  };
}

export interface DataRow {
  key: string;
  gb: number;
}

export interface DataResult {
  ok: boolean;
  empty: boolean;
  bad: Bad[];
  rows: DataRow[];
  totalGb: number;
  perDay: number;
  days: number;
  limit: number;
  usedPct: number;
  leftGb: number;
  over: boolean;
}

const EMPTY_DATA: DataResult = {
  ok: false,
  empty: false,
  bad: [],
  rows: [],
  totalGb: 0,
  perDay: 0,
  days: 30,
  limit: 0,
  usedPct: 0,
  leftGb: 0,
  over: false,
};

export function computeData(s: Settings): DataResult {
  const bad = findBad(s, "data");
  if (bad.length > 0) return { ...EMPTY_DATA, bad };
  const days = parseField(s.days, 1, 31).v;
  const limit = val(s.limit);
  const rows: DataRow[] = [];
  let total = 0;
  for (let i = 0; i < ACTIVITY_KEYS.length; i++) {
    const count = val(s.counts[i] ?? "");
    const hours = val(s.hours[i] ?? "");
    if (count <= 0) continue;
    if (hours <= 0) continue;
    const gb = count * hours * days * val(s.gb[i] ?? "");
    rows.push({ key: ACTIVITY_KEYS[i] ?? "", gb });
    total += gb;
  }
  if (rows.length === 0) {
    return { ...EMPTY_DATA, ok: true, empty: true, days, limit };
  }
  return {
    ok: true,
    empty: false,
    bad: [],
    rows,
    totalGb: total,
    perDay: total / days,
    days,
    limit,
    usedPct: limit > 0 ? (total / limit) * 100 : 0,
    leftGb: limit - total,
    over: limit > 0 && total > limit,
  };
}
