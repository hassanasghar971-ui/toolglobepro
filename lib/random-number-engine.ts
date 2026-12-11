export const SETTINGS_KEY = "tgp-random-number-settings";
export const MAX_COUNT = 10000;
export const MAX_DICE = 100;
export const MAX_SIDES = 1000;
export const MAX_MODIFIER = 100000;
export const MAX_FLIPS = 10000;
export const MAX_LINES = 50;
export const MAX_PICK = 50;
export const MAX_BONUS = 10;
export const MAX_POOL = 100000;
export const MAX_ABS = 9000000000000000;
export const MAX_DECIMALS = 10;

const TWO32 = 4294967296;
const TWO53 = 9007199254740992;
const BUFFER = new Uint32Array(1);
const STRIP_CODES: number[] = [8206, 8207, 1564, 8234, 8235, 8236, 8237, 8238, 8294, 8295, 8296, 8297];

export const TAB_IDS: string[] = ["numbers", "dice", "coin", "lottery"];
export const SORT_IDS: string[] = ["none", "asc", "desc"];
export const SEPARATOR_IDS: string[] = ["comma", "space", "newline"];
export const DIGIT_IDS: string[] = ["standard", "arabic", "persian"];
export const COIN_IDS: string[] = ["coin", "yesno"];

export interface RandomSettings {
  tab: string;
  minText: string;
  maxText: string;
  countText: string;
  decimalsText: string;
  unique: boolean;
  sort: string;
  separator: string;
  digits: string;
  sidesText: string;
  diceCountText: string;
  dropText: string;
  modText: string;
  coinMode: string;
  flipsText: string;
  mainPickText: string;
  mainMaxText: string;
  bonusPickText: string;
  bonusMaxText: string;
  linesText: string;
}

export interface NumberRun {
  ok: boolean;
  error: string;
  texts: string[];
  count: number;
  sum: string;
  average: string;
  lowest: string;
  highest: string;
}

export interface DiceRun {
  ok: boolean;
  error: string;
  notation: string;
  rolls: number[];
  dropped: boolean[];
  sum: number;
  modifier: number;
  total: number;
  highest: number;
  lowest: number;
}

export interface CoinRun {
  ok: boolean;
  error: string;
  flips: boolean[];
  heads: number;
  tails: number;
  streak: number;
}

export interface LotteryLine {
  main: string[];
  bonus: string[];
}

export interface LotteryRun {
  ok: boolean;
  error: string;
  lines: LotteryLine[];
  odds: string;
}

export const EMPTY_NUMBERS: NumberRun = {
  ok: false,
  error: "",
  texts: [],
  count: 0,
  sum: "",
  average: "",
  lowest: "",
  highest: "",
};

export const EMPTY_DICE: DiceRun = {
  ok: false,
  error: "",
  notation: "",
  rolls: [],
  dropped: [],
  sum: 0,
  modifier: 0,
  total: 0,
  highest: 0,
  lowest: 0,
};

export const EMPTY_COIN: CoinRun = {
  ok: false,
  error: "",
  flips: [],
  heads: 0,
  tails: 0,
  streak: 0,
};

export const EMPTY_LOTTERY: LotteryRun = {
  ok: false,
  error: "",
  lines: [],
  odds: "",
};

export function defaultSettings(): RandomSettings {
  return {
    tab: "numbers",
    minText: "1",
    maxText: "100",
    countText: "1",
    decimalsText: "0",
    unique: false,
    sort: "none",
    separator: "comma",
    digits: "standard",
    sidesText: "6",
    diceCountText: "2",
    dropText: "0",
    modText: "0",
    coinMode: "coin",
    flipsText: "1",
    mainPickText: "6",
    mainMaxText: "49",
    bonusPickText: "0",
    bonusMaxText: "10",
    linesText: "1",
  };
}

function normalizeDigits(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (STRIP_CODES.includes(code)) {
      continue;
    }
    if (code >= 1632 && code <= 1641) {
      out += String(code - 1632);
    } else if (code >= 1776 && code <= 1785) {
      out += String(code - 1776);
    } else if (code === 1643) {
      out += ".";
    } else if (code === 1644) {
      out += ",";
    } else if (code === 8722) {
      out += "-";
    } else if (code === 160) {
      out += " ";
    } else {
      out += text.charAt(i);
    }
  }
  return out;
}

export function convertDigits(text: string, style: string): string {
  const base = style === "arabic" ? 1632 : style === "persian" ? 1776 : 0;
  if (base === 0) {
    return text;
  }
  return text.replace(/[0-9]/g, (d) => String.fromCharCode(base + d.charCodeAt(0) - 48));
}

export function parseNumber(text: string): number {
  let s = normalizeDigits(text).replace(/\s+/g, "");
  if (s === "") {
    return Number.NaN;
  }
  if (s.indexOf(",") >= 0) {
    if (s.indexOf(".") >= 0) {
      s = s.replace(/,/g, "");
    } else if (/^[+-]?\d{1,3}(,\d{3})+$/.test(s)) {
      s = s.replace(/,/g, "");
    } else {
      s = s.replace(",", ".");
    }
  }
  if (!/\d/.test(s)) {
    return Number.NaN;
  }
  if (!/^[+-]?\d*\.?\d*$/.test(s)) {
    return Number.NaN;
  }
  const n = Number(s);
  if (n === 0) {
    return 0;
  }
  return n;
}

export function parseWhole(text: string, low: number, high: number): number {
  const n = parseNumber(text);
  if (!Number.isFinite(n)) {
    return Number.NaN;
  }
  if (Math.floor(n) !== n) {
    return Number.NaN;
  }
  if (n < low) {
    return Number.NaN;
  }
  if (n > high) {
    return Number.NaN;
  }
  return n;
}

function rawUint32(): number {
  if (typeof crypto !== "undefined") {
    if (typeof crypto.getRandomValues === "function") {
      crypto.getRandomValues(BUFFER);
      return BUFFER[0] ?? 0;
    }
  }
  return Math.floor(Math.random() * TWO32);
}

function pick53(): number {
  const hi = rawUint32() % 2097152;
  const lo = rawUint32();
  return hi * TWO32 + lo;
}

export function randomBelow(n: number): number {
  if (!(n >= 1)) {
    return 0;
  }
  if (n <= TWO32) {
    const limit = TWO32 - (TWO32 % n);
    let x = rawUint32();
    while (x >= limit) {
      x = rawUint32();
    }
    return x % n;
  }
  const limit53 = TWO53 - (TWO53 % n);
  let y = pick53();
  while (y >= limit53) {
    y = pick53();
  }
  return y % n;
}

export function uniqueNumbers(low: number, count: number, width: number): number[] {
  const out: number[] = [];
  if (count * 3 <= width) {
    const seen = new Set<number>();
    while (out.length < count) {
      const v = low + randomBelow(width);
      if (!seen.has(v)) {
        seen.add(v);
        out.push(v);
      }
    }
    return out;
  }
  const pool: number[] = [];
  for (let i = 0; i < width; i += 1) {
    pool.push(low + i);
  }
  for (let i = 0; i < count; i += 1) {
    const j = i + randomBelow(width - i);
    const a = pool[i] ?? 0;
    const b = pool[j] ?? 0;
    pool[i] = b;
    pool[j] = a;
    out.push(b);
  }
  return out;
}

function formatScaled(value: number, decimals: number): string {
  if (decimals === 0) {
    return String(value);
  }
  return (value / Math.pow(10, decimals)).toFixed(decimals);
}

function failNumbers(code: string): NumberRun {
  return { ...EMPTY_NUMBERS, error: code };
}

export function rangeSize(minText: string, maxText: string, decimalsText: string): number {
  const d = decimalsText.trim() === "" ? 0 : parseWhole(decimalsText, 0, MAX_DECIMALS);
  if (!Number.isFinite(d)) {
    return Number.NaN;
  }
  const lo = parseNumber(minText);
  const hi = parseNumber(maxText);
  if (!Number.isFinite(lo)) {
    return Number.NaN;
  }
  if (!Number.isFinite(hi)) {
    return Number.NaN;
  }
  const scale = Math.pow(10, d);
  const smin = Math.round(lo * scale);
  const smax = Math.round(hi * scale);
  if (Math.abs(smin) > MAX_ABS) {
    return Number.NaN;
  }
  if (Math.abs(smax) > MAX_ABS) {
    return Number.NaN;
  }
  if (smin > smax) {
    return Number.NaN;
  }
  const width = smax - smin + 1;
  if (width > TWO53) {
    return Number.NaN;
  }
  return width;
}

export function runNumbers(
  minText: string,
  maxText: string,
  countText: string,
  decimalsText: string,
  unique: boolean,
  sort: string,
): NumberRun {
  const lo = parseNumber(minText);
  if (!Number.isFinite(lo)) {
    return failNumbers("min");
  }
  const hi = parseNumber(maxText);
  if (!Number.isFinite(hi)) {
    return failNumbers("max");
  }
  const d = decimalsText.trim() === "" ? 0 : parseWhole(decimalsText, 0, MAX_DECIMALS);
  if (!Number.isFinite(d)) {
    return failNumbers("decimals");
  }
  const count = parseWhole(countText, 1, MAX_COUNT);
  if (!Number.isFinite(count)) {
    return failNumbers("count");
  }
  const scale = Math.pow(10, d);
  const smin = Math.round(lo * scale);
  const smax = Math.round(hi * scale);
  if (Math.abs(smin) > MAX_ABS) {
    return failNumbers("range");
  }
  if (Math.abs(smax) > MAX_ABS) {
    return failNumbers("range");
  }
  if (smin > smax) {
    return failNumbers("order");
  }
  const width = smax - smin + 1;
  if (width > TWO53) {
    return failNumbers("range");
  }
  if (unique && count > width) {
    return failNumbers("unique");
  }
  let values: number[] = [];
  if (unique) {
    values = uniqueNumbers(smin, count, width);
  } else {
    for (let i = 0; i < count; i += 1) {
      values.push(smin + randomBelow(width));
    }
  }
  if (sort === "asc") {
    values.sort((a, b) => a - b);
  } else if (sort === "desc") {
    values.sort((a, b) => b - a);
  }
  let sumScaled = 0;
  let lowest = values[0] ?? 0;
  let highest = lowest;
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i] ?? 0;
    sumScaled += v;
    if (v < lowest) {
      lowest = v;
    }
    if (v > highest) {
      highest = v;
    }
  }
  const avgDecimals = Math.min(MAX_DECIMALS, d + 2);
  return {
    ok: true,
    error: "",
    texts: values.map((v) => formatScaled(v, d)),
    count: values.length,
    sum: formatScaled(sumScaled, d),
    average: (sumScaled / scale / values.length).toFixed(avgDecimals),
    lowest: formatScaled(lowest, d),
    highest: formatScaled(highest, d),
  };
}

function failDice(code: string): DiceRun {
  return { ...EMPTY_DICE, error: code };
}

export function rollDice(countText: string, sidesText: string, dropText: string, modText: string): DiceRun {
  const count = parseWhole(countText, 1, MAX_DICE);
  if (!Number.isFinite(count)) {
    return failDice("diceCount");
  }
  const sides = parseWhole(sidesText, 2, MAX_SIDES);
  if (!Number.isFinite(sides)) {
    return failDice("diceSides");
  }
  const drop = dropText.trim() === "" ? 0 : parseWhole(dropText, 0, count - 1);
  if (!Number.isFinite(drop)) {
    return failDice("diceDrop");
  }
  const modifier = modText.trim() === "" ? 0 : parseWhole(modText, 0 - MAX_MODIFIER, MAX_MODIFIER);
  if (!Number.isFinite(modifier)) {
    return failDice("diceModifier");
  }
  const rolls: number[] = [];
  const dropped: boolean[] = [];
  for (let i = 0; i < count; i += 1) {
    rolls.push(1 + randomBelow(sides));
    dropped.push(false);
  }
  if (drop > 0) {
    const order: number[] = [];
    for (let i = 0; i < count; i += 1) {
      order.push(i);
    }
    order.sort((a, b) => (rolls[a] ?? 0) - (rolls[b] ?? 0));
    for (let k = 0; k < drop; k += 1) {
      dropped[order[k] ?? 0] = true;
    }
  }
  let sum = 0;
  let highest = 0;
  let lowest = 0;
  let seen = false;
  for (let i = 0; i < count; i += 1) {
    if (dropped[i] === true) {
      continue;
    }
    const v = rolls[i] ?? 0;
    sum += v;
    if (!seen) {
      highest = v;
      lowest = v;
      seen = true;
    } else {
      if (v > highest) {
        highest = v;
      }
      if (v < lowest) {
        lowest = v;
      }
    }
  }
  const tail = modifier > 0 ? "+" + String(modifier) : modifier < 0 ? "-" + String(Math.abs(modifier)) : "";
  return {
    ok: true,
    error: "",
    notation: String(count) + "d" + String(sides) + tail,
    rolls,
    dropped,
    sum,
    modifier,
    total: sum + modifier,
    highest,
    lowest,
  };
}

export function flipCoins(countText: string): CoinRun {
  const count = parseWhole(countText, 1, MAX_FLIPS);
  if (!Number.isFinite(count)) {
    return { ...EMPTY_COIN, error: "flips" };
  }
  const flips: boolean[] = [];
  let heads = 0;
  let streak = 0;
  let current = 0;
  let previous = false;
  for (let i = 0; i < count; i += 1) {
    const isHeads = randomBelow(2) === 1;
    flips.push(isHeads);
    if (isHeads) {
      heads += 1;
    }
    if (i > 0 && isHeads === previous) {
      current += 1;
    } else {
      current = 1;
    }
    if (current > streak) {
      streak = current;
    }
    previous = isHeads;
  }
  return { ok: true, error: "", flips, heads, tails: count - heads, streak };
}

function combinations(n: number, k: number): number {
  const small = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= small; i += 1) {
    result = (result * (n - small + i)) / i;
  }
  return result;
}

function formatOdds(value: number): string {
  if (!Number.isFinite(value)) {
    return "1e300+";
  }
  if (value <= 9000000000000000) {
    return Math.round(value).toLocaleString("en-US");
  }
  return value.toExponential(2);
}

export function lotteryOdds(
  mainPickText: string,
  mainMaxText: string,
  bonusPickText: string,
  bonusMaxText: string,
): string {
  const mp = parseWhole(mainPickText, 1, MAX_PICK);
  if (!Number.isFinite(mp)) {
    return "";
  }
  const mm = parseWhole(mainMaxText, mp, MAX_POOL);
  if (!Number.isFinite(mm)) {
    return "";
  }
  const bp = bonusPickText.trim() === "" ? 0 : parseWhole(bonusPickText, 0, MAX_BONUS);
  if (!Number.isFinite(bp)) {
    return "";
  }
  let total = combinations(mm, mp);
  if (bp > 0) {
    const bm = parseWhole(bonusMaxText, bp, MAX_POOL);
    if (!Number.isFinite(bm)) {
      return "";
    }
    total = total * combinations(bm, bp);
  }
  return formatOdds(total);
}

function padNumber(value: number, width: number): string {
  let s = String(value);
  while (s.length < width) {
    s = "0" + s;
  }
  return s;
}

function drawSet(pick: number, max: number, width: number): string[] {
  const picks = uniqueNumbers(1, pick, max);
  picks.sort((a, b) => a - b);
  return picks.map((v) => padNumber(v, width));
}

function failLottery(code: string): LotteryRun {
  return { ...EMPTY_LOTTERY, error: code };
}

export function drawLottery(
  mainPickText: string,
  mainMaxText: string,
  bonusPickText: string,
  bonusMaxText: string,
  linesText: string,
): LotteryRun {
  const mainPick = parseWhole(mainPickText, 1, MAX_PICK);
  if (!Number.isFinite(mainPick)) {
    return failLottery("mainPick");
  }
  const mainMax = parseWhole(mainMaxText, mainPick, MAX_POOL);
  if (!Number.isFinite(mainMax)) {
    return failLottery("mainMax");
  }
  const bonusPick = bonusPickText.trim() === "" ? 0 : parseWhole(bonusPickText, 0, MAX_BONUS);
  if (!Number.isFinite(bonusPick)) {
    return failLottery("bonusPick");
  }
  let bonusMax = 0;
  if (bonusPick > 0) {
    bonusMax = parseWhole(bonusMaxText, bonusPick, MAX_POOL);
    if (!Number.isFinite(bonusMax)) {
      return failLottery("bonusMax");
    }
  }
  const lineCount = parseWhole(linesText, 1, MAX_LINES);
  if (!Number.isFinite(lineCount)) {
    return failLottery("lines");
  }
  const mainWidth = String(mainMax).length;
  const bonusWidth = String(bonusMax).length;
  const lines: LotteryLine[] = [];
  for (let i = 0; i < lineCount; i += 1) {
    lines.push({
      main: drawSet(mainPick, mainMax, mainWidth),
      bonus: bonusPick > 0 ? drawSet(bonusPick, bonusMax, bonusWidth) : [],
    });
  }
  return {
    ok: true,
    error: "",
    lines,
    odds: lotteryOdds(mainPickText, mainMaxText, bonusPickText, bonusMaxText),
  };
}

function pickText(raw: { [key: string]: unknown }, key: string, fallback: string): string {
  const v = raw[key];
  if (typeof v === "string" && v.length <= 20) {
    return v;
  }
  return fallback;
}

function pickChoice(raw: { [key: string]: unknown }, key: string, allowed: string[], fallback: string): string {
  const v = pickText(raw, key, fallback);
  return allowed.includes(v) ? v : fallback;
}

export function loadSettings(): RandomSettings {
  const base = defaultSettings();
  try {
    if (typeof localStorage === "undefined") {
      return base;
    }
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (!stored) {
      return base;
    }
    const raw = JSON.parse(stored) as { [key: string]: unknown };
    if (raw === null) {
      return base;
    }
    if (typeof raw !== "object") {
      return base;
    }
    return {
      tab: pickChoice(raw, "tab", TAB_IDS, base.tab),
      minText: pickText(raw, "minText", base.minText),
      maxText: pickText(raw, "maxText", base.maxText),
      countText: pickText(raw, "countText", base.countText),
      decimalsText: pickText(raw, "decimalsText", base.decimalsText),
      unique: raw["unique"] === true,
      sort: pickChoice(raw, "sort", SORT_IDS, base.sort),
      separator: pickChoice(raw, "separator", SEPARATOR_IDS, base.separator),
      digits: pickChoice(raw, "digits", DIGIT_IDS, base.digits),
      sidesText: pickText(raw, "sidesText", base.sidesText),
      diceCountText: pickText(raw, "diceCountText", base.diceCountText),
      dropText: pickText(raw, "dropText", base.dropText),
      modText: pickText(raw, "modText", base.modText),
      coinMode: pickChoice(raw, "coinMode", COIN_IDS, base.coinMode),
      flipsText: pickText(raw, "flipsText", base.flipsText),
      mainPickText: pickText(raw, "mainPickText", base.mainPickText),
      mainMaxText: pickText(raw, "mainMaxText", base.mainMaxText),
      bonusPickText: pickText(raw, "bonusPickText", base.bonusPickText),
      bonusMaxText: pickText(raw, "bonusMaxText", base.bonusMaxText),
      linesText: pickText(raw, "linesText", base.linesText),
    };
  } catch {
    return base;
  }
}

export function saveSettings(settings: RandomSettings): void {
  try {
    if (typeof localStorage === "undefined") {
      return;
    }
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
