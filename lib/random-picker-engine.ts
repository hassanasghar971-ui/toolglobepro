export const MAX_LIST_ITEMS = 5000;
export const MAX_LIST_CHARS = 300000;
export const MAX_FILE_BYTES = 1048576;
export const MAX_PICK = 1000;
export const MAX_WHEEL = 40;
export const MAX_NUMBERS = 10000;
export const MAX_DICE = 100;
export const MAX_COINS = 1000;
export const MAX_ABS = 1000000000000000;

const TWO32 = 4294967296;
const TWO53 = 9007199254740992;

export function randomUint32(): number {
  const buf = new Uint32Array(1);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(buf);
    return buf[0] ?? 0;
  }
  return Math.floor(Math.random() * TWO32);
}

export function randomBelow(n: number): number {
  const m = Math.floor(n);
  if (!(m > 1)) return 0;
  if (m <= TWO32) {
    const limit = TWO32 - (TWO32 % m);
    let x = randomUint32();
    while (x >= limit) x = randomUint32();
    return x % m;
  }
  const limit2 = TWO53 - (TWO53 % m);
  let v = (randomUint32() % 2097152) * TWO32 + randomUint32();
  while (v >= limit2) v = (randomUint32() % 2097152) * TWO32 + randomUint32();
  return v % m;
}

export function randomFloat(): number {
  return randomBelow(TWO53) / TWO53;
}

export function parseIntSafe(text: string): number {
  const t = text.trim();
  if (!/^-?\d+$/.test(t)) return NaN;
  return Number(t);
}

export function parseNumber(text: string): number {
  const t = text.trim();
  if (!/^-?\d+(\.\d+)?$/.test(t)) return NaN;
  return Number(t);
}

export interface ParsedList {
  items: string[];
  removed: number;
  truncated: boolean;
  tooLong: boolean;
}

export function parseList(text: string, dedupe: boolean, commas: boolean): ParsedList {
  const source = text.length > MAX_LIST_CHARS ? text.slice(0, MAX_LIST_CHARS) : text;
  const parts = commas ? source.split(/[\r\n,;]+/) : source.split(/\r?\n/);
  const seen = new Set<string>();
  const items: string[] = [];
  let removed = 0;
  let truncated = false;
  for (const part of parts) {
    const t = part.trim();
    if (t === "") continue;
    if (dedupe) {
      const key = t.toLowerCase();
      if (seen.has(key)) {
        removed += 1;
        continue;
      }
      seen.add(key);
    }
    if (items.length >= MAX_LIST_ITEMS) {
      truncated = true;
      break;
    }
    items.push(t);
  }
  return { items, removed, truncated, tooLong: text.length > MAX_LIST_CHARS };
}

export function shuffle(items: string[]): string[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randomBelow(i + 1);
    const a = out[i] ?? "";
    const b = out[j] ?? "";
    out[i] = b;
    out[j] = a;
  }
  return out;
}

export function pickItems(items: string[], count: number, noRepeat: boolean): string[] {
  if (items.length === 0) return [];
  if (noRepeat) return shuffle(items).slice(0, Math.min(count, items.length));
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(items[randomBelow(items.length)] ?? "");
  }
  return out;
}

export function removeOnce(items: string[], picks: string[]): string[] {
  const counts = new Map<string, number>();
  for (const p of picks) counts.set(p, (counts.get(p) ?? 0) + 1);
  const out: string[] = [];
  for (const item of items) {
    const c = counts.get(item) ?? 0;
    if (c > 0) {
      counts.set(item, c - 1);
    } else {
      out.push(item);
    }
  }
  return out;
}

export function splitTeams(items: string[], mode: string, n: number): string[][] {
  const mixed = shuffle(items);
  const count = mode === "size" ? Math.ceil(mixed.length / n) : n;
  if (count < 1) return [];
  const teams: string[][] = [];
  for (let i = 0; i < count; i += 1) teams.push([]);
  mixed.forEach((name, index) => {
    const bucket = teams[index % count];
    if (bucket !== undefined) bucket.push(name);
  });
  return teams;
}

export function csvCell(value: string): string {
  let v = value;
  if (/^[=+@\t\r]/.test(v)) {
    v = "'" + v;
  } else if (/^-[^\d.]/.test(v)) {
    v = "'" + v;
  }
  if (/[",\r\n]/.test(v)) {
    return '"' + v.replace(/"/g, '""') + '"';
  }
  return v;
}

export function listToCsv(header: string, items: string[], plain?: boolean): string {
  const rows = items.map((v, i) => String(i + 1) + "," + (plain === true ? v : csvCell(v)));
  return ["No," + header].concat(rows).join("\r\n");
}

export function teamsToText(teams: string[][]): string {
  return teams
    .map((t, i) => "Team " + String(i + 1) + " (" + String(t.length) + ")\n" + t.map((m) => "- " + m).join("\n"))
    .join("\n\n");
}

export function teamsToCsv(teams: string[][]): string {
  const rows: string[] = ["Team,Member"];
  teams.forEach((t, i) => {
    t.forEach((m) => {
      rows.push("Team " + String(i + 1) + "," + csvCell(m));
    });
  });
  return rows.join("\r\n");
}

export interface NumberOptions {
  min: string;
  max: string;
  count: string;
  unique: boolean;
  decimals: string;
  sort: string;
}

export interface NumberOutcome {
  values: string[];
  error: string;
}

export function generateNumbers(o: NumberOptions): NumberOutcome {
  const fail = (message: string): NumberOutcome => ({ values: [], error: message });
  const min = parseNumber(o.min);
  const max = parseNumber(o.max);
  if (Number.isNaN(min) || Number.isNaN(max)) {
    return fail("Enter valid numbers for Minimum and Maximum.");
  }
  const decimals = parseIntSafe(o.decimals);
  const count = parseIntSafe(o.count);
  if (Number.isNaN(decimals) || decimals < 0 || decimals > 6) {
    return fail("Decimal places must be a whole number from 0 to 6.");
  }
  if (Number.isNaN(count) || count < 1 || count > MAX_NUMBERS) {
    return fail("How many numbers must be between 1 and 10,000.");
  }
  if (min > max) return fail("Minimum cannot be larger than Maximum.");
  if (Math.abs(min) > MAX_ABS || Math.abs(max) > MAX_ABS) {
    return fail("Use numbers between -1,000,000,000,000,000 and 1,000,000,000,000,000.");
  }
  if (decimals === 0 && (!Number.isInteger(min) || !Number.isInteger(max))) {
    return fail("With 0 decimal places use whole numbers, or raise Decimal places.");
  }
  const scale = Math.pow(10, decimals);
  const lo = Math.round(min * scale);
  const hi = Math.round(max * scale);
  const span = hi - lo + 1;
  if (span > 9000000000000000) {
    return fail("That range is too large for the chosen decimal places.");
  }
  if (o.unique && count > span) {
    return fail("You asked for " + String(count) + " unique numbers but this range only holds " + String(span) + ".");
  }
  const picked: number[] = [];
  if (o.unique) {
    if (span <= 200000) {
      const pool: number[] = [];
      for (let i = 0; i < span; i += 1) pool.push(lo + i);
      for (let i = 0; i < count; i += 1) {
        const j = i + randomBelow(span - i);
        const a = pool[i] ?? 0;
        const b = pool[j] ?? 0;
        pool[i] = b;
        pool[j] = a;
        picked.push(b);
      }
    } else {
      const seen = new Set<number>();
      while (picked.length < count) {
        const v = lo + randomBelow(span);
        if (!seen.has(v)) {
          seen.add(v);
          picked.push(v);
        }
      }
    }
  } else {
    for (let i = 0; i < count; i += 1) picked.push(lo + randomBelow(span));
  }
  if (o.sort === "asc") picked.sort((a, b) => a - b);
  if (o.sort === "desc") picked.sort((a, b) => b - a);
  const values = picked.map((v) => (decimals === 0 ? String(v) : (v / scale).toFixed(decimals)));
  return { values, error: "" };
}

export interface NumberStats {
  count: number;
  sum: string;
  average: string;
  min: string;
  max: string;
}

export function numberStats(values: string[], decimals: number): NumberStats {
  if (values.length === 0) {
    return { count: 0, sum: "0", average: "0", min: "0", max: "0" };
  }
  let sum = 0;
  let lo = Number(values[0] ?? "0");
  let hi = lo;
  for (const text of values) {
    const v = Number(text);
    sum += v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const d = Math.max(0, decimals);
  const avgD = Math.min(d + 2, 8);
  return {
    count: values.length,
    sum: sum.toFixed(d),
    average: (sum / values.length).toFixed(avgD),
    min: lo.toFixed(d),
    max: hi.toFixed(d),
  };
}

export interface DiceOutcome {
  rolls: number[];
  modifier: number;
  total: number;
  notation: string;
  error: string;
}

export const EMPTY_DICE: DiceOutcome = { rolls: [], modifier: 0, total: 0, notation: "", error: "" };

export function rollNotation(text: string): DiceOutcome {
  const clean = text.replace(/\s+/g, "").toLowerCase();
  const m = /^(\d{1,3})?d(\d{1,5})([+-]\d{1,6})?$/.exec(clean);
  if (m === null) {
    return { ...EMPTY_DICE, error: "Use dice notation like d20, 2d6 or 3d8+2." };
  }
  const count = Number(m[1] ?? "1");
  const sides = Number(m[2] ?? "0");
  const modifier = Number(m[3] ?? "0");
  if (count < 1 || count > MAX_DICE) {
    return { ...EMPTY_DICE, error: "Roll between 1 and 100 dice at a time." };
  }
  if (sides < 2 || sides > 10000) {
    return { ...EMPTY_DICE, error: "A die needs between 2 and 10,000 sides." };
  }
  const rolls: number[] = [];
  let total = modifier;
  for (let i = 0; i < count; i += 1) {
    const r = 1 + randomBelow(sides);
    rolls.push(r);
    total += r;
  }
  const modText = modifier > 0 ? "+" + String(modifier) : modifier < 0 ? String(modifier) : "";
  return {
    rolls,
    modifier,
    total,
    notation: String(count) + "d" + String(sides) + modText,
    error: "",
  };
}

export function diceText(o: DiceOutcome): string {
  const modPart = o.modifier > 0 ? " + " + String(o.modifier) : o.modifier < 0 ? " - " + String(Math.abs(o.modifier)) : "";
  return o.notation + ": " + o.rolls.join(" + ") + modPart + " = " + String(o.total);
}

export function flipCoins(n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i += 1) out.push(randomBelow(2) === 0 ? "Heads" : "Tails");
  return out;
}
