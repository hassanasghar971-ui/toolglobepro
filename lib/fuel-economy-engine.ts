export const SETTINGS_KEY = "tgp-fuel-economy-settings";
export const KM_PER_MILE = 1.609344;
export const LITRES_PER_US_GALLON = 3.785411784;
export const LITRES_PER_UK_GALLON = 4.54609;
export const MAX_VALUE = 1000000;
export const MAX_PEOPLE = 100;

export const TAB_IDS: string[] = ["convert", "trip", "compare", "range"];
export const FAMILY_IDS: string[] = ["fuel", "electric"];
export const DISTANCE_IDS: string[] = ["km", "mi"];
export const PEOPLE_CHIPS: number[] = [1, 2, 3, 4, 5];

export interface EconomyUnit {
  id: string;
  label: string;
  family: string;
  inverse: boolean;
  k: number;
  samples: number[];
}

export interface VolumeUnit {
  id: string;
  label: string;
  short: string;
  family: string;
  per: number;
}

export interface FuelSettings {
  tab: string;
  family: string;
  fromUnit: string;
  toUnit: string;
  consUnit: string;
  distUnit: string;
  volUnit: string;
  currency: string;
}

export interface UnitDefaults {
  fromUnit: string;
  toUnit: string;
  consUnit: string;
  volUnit: string;
}

export interface ExampleValues {
  convValue: string;
  dist: string;
  cons: string;
  price: string;
  people: string;
  tank: string;
  yearly: string;
  consB: string;
}

export interface TripResult {
  error: string;
  people: number;
  km: number;
  amount: number;
  amountInUnit: number;
  hasPrice: boolean;
  cost: number;
  perPerson: number;
  perKm: number;
  perMile: number;
}

export interface RangeResult {
  error: string;
  km: number;
  miles: number;
}

export interface CompareResult {
  error: string;
  km: number;
  amountA: number;
  amountB: number;
  hasPrice: boolean;
  costA: number;
  costB: number;
  per100A: number;
  per100B: number;
  saving: number;
  percent: number;
  better: string;
}

export const FALLBACK_UNIT: EconomyUnit = {
  id: "l100",
  label: "L/100 km",
  family: "fuel",
  inverse: false,
  k: 1,
  samples: [4, 5, 6, 7, 8, 10, 12, 15],
};

export const ECONOMY_UNITS: EconomyUnit[] = [
  FALLBACK_UNIT,
  { id: "kml", label: "km/L", family: "fuel", inverse: true, k: 100, samples: [5, 8, 10, 12, 15, 18, 20, 25] },
  {
    id: "mpgus",
    label: "mpg (US)",
    family: "fuel",
    inverse: true,
    k: (100 * LITRES_PER_US_GALLON) / KM_PER_MILE,
    samples: [15, 20, 25, 30, 35, 40, 50, 60],
  },
  {
    id: "mpguk",
    label: "mpg (UK)",
    family: "fuel",
    inverse: true,
    k: (100 * LITRES_PER_UK_GALLON) / KM_PER_MILE,
    samples: [20, 30, 35, 40, 45, 50, 55, 60],
  },
  { id: "mil", label: "miles/L", family: "fuel", inverse: true, k: 100 / KM_PER_MILE, samples: [3, 5, 8, 10, 12, 15, 20, 25] },
  {
    id: "gal100",
    label: "US gal/100 mi",
    family: "fuel",
    inverse: false,
    k: LITRES_PER_US_GALLON / KM_PER_MILE,
    samples: [2, 3, 4, 5, 6, 7, 8, 10],
  },
  { id: "kwh100", label: "kWh/100 km", family: "electric", inverse: false, k: 1, samples: [12, 14, 16, 18, 20, 22, 25, 30] },
  { id: "kmkwh", label: "km/kWh", family: "electric", inverse: true, k: 100, samples: [3, 4, 5, 6, 7, 8] },
  { id: "mikwh", label: "miles/kWh", family: "electric", inverse: true, k: 100 / KM_PER_MILE, samples: [2, 2.5, 3, 3.5, 4, 4.5, 5] },
  { id: "whkm", label: "Wh/km", family: "electric", inverse: false, k: 0.1, samples: [120, 140, 160, 180, 200, 220, 250] },
  { id: "whmi", label: "Wh/mile", family: "electric", inverse: false, k: 0.1 / KM_PER_MILE, samples: [200, 250, 300, 350, 400, 450] },
  { id: "kwh100mi", label: "kWh/100 mi", family: "electric", inverse: false, k: 1 / KM_PER_MILE, samples: [20, 25, 30, 35, 40, 45, 50] },
];

const FALLBACK_VOLUME: VolumeUnit = { id: "litre", label: "litre", short: "L", family: "fuel", per: 1 };

export const VOLUME_UNITS: VolumeUnit[] = [
  FALLBACK_VOLUME,
  { id: "usgal", label: "US gallon", short: "US gal", family: "fuel", per: LITRES_PER_US_GALLON },
  { id: "ukgal", label: "UK gallon", short: "UK gal", family: "fuel", per: LITRES_PER_UK_GALLON },
  { id: "kwh", label: "kWh", short: "kWh", family: "electric", per: 1 },
];

export const DEFAULT_SETTINGS: FuelSettings = {
  tab: "convert",
  family: "fuel",
  fromUnit: "mpgus",
  toUnit: "l100",
  consUnit: "kml",
  distUnit: "km",
  volUnit: "litre",
  currency: "",
};

export function unitDefaults(family: string): UnitDefaults {
  if (family === "electric") {
    return { fromUnit: "mikwh", toUnit: "kwh100", consUnit: "kwh100", volUnit: "kwh" };
  }
  return { fromUnit: "mpgus", toUnit: "l100", consUnit: "kml", volUnit: "litre" };
}

export function exampleFor(family: string): ExampleValues {
  if (family === "electric") {
    return { convValue: "4", dist: "300", cons: "16", price: "0.15", people: "1", tank: "60", yearly: "15000", consB: "20" };
  }
  return { convValue: "30", dist: "300", cons: "12", price: "1.5", people: "1", tank: "50", yearly: "15000", consB: "15" };
}

export function unitsFor(family: string): EconomyUnit[] {
  return ECONOMY_UNITS.filter((u) => u.family === family);
}

export function volumeUnitsFor(family: string): VolumeUnit[] {
  return VOLUME_UNITS.filter((v) => v.family === family);
}

export function unitById(id: string): EconomyUnit {
  return ECONOMY_UNITS.find((u) => u.id === id) ?? FALLBACK_UNIT;
}

export function volumeById(id: string): VolumeUnit {
  return VOLUME_UNITS.find((v) => v.id === id) ?? FALLBACK_VOLUME;
}

export function distanceFactor(id: string): number {
  return id === "mi" ? KM_PER_MILE : 1;
}

export function toBase(unit: EconomyUnit, value: number): number {
  return unit.inverse ? unit.k / value : value * unit.k;
}

export function fromBase(unit: EconomyUnit, base: number): number {
  return unit.inverse ? unit.k / base : base / unit.k;
}

export function convertValue(value: number, fromId: string, toId: string): number {
  return fromBase(unitById(toId), toBase(unitById(fromId), value));
}

export function normalizeDigits(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 0x660 && code <= 0x669) {
      out += String.fromCharCode(code - 0x660 + 48);
    } else if (code >= 0x6f0 && code <= 0x6f9) {
      out += String.fromCharCode(code - 0x6f0 + 48);
    } else if (code === 0x66b) {
      out += ".";
    } else {
      out += ch;
    }
  }
  return out;
}

export function parseNumber(text: string): number {
  const cleaned = normalizeDigits(text).replace(/\s/g, "");
  if (cleaned === "") return NaN;
  let s = cleaned;
  if (s.includes(",")) {
    const commas = (s.match(/,/g) ?? []).length;
    if (s.includes(".")) {
      s = s.split(",").join("");
    } else if (/^\d+,\d{3}$/.test(s)) {
      s = s.split(",").join("");
    } else if (commas > 1) {
      s = s.split(",").join("");
    } else {
      s = s.replace(",", ".");
    }
  }
  if (!/^\d*\.?\d*$/.test(s)) return NaN;
  if (s === ".") return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

export function niceNumber(n: number): string {
  if (!Number.isFinite(n)) return "-";
  const a = Math.abs(n);
  if (a === 0) return "0";
  if (a >= 1e15) return n.toExponential(2);
  if (a < 0.001) return n.toPrecision(2);
  let digits = 3;
  if (a >= 1000) {
    digits = 0;
  } else if (a >= 100) {
    digits = 1;
  } else if (a >= 1) {
    digits = 2;
  }
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export function formatMoney(n: number, currency: string): string {
  if (!Number.isFinite(n)) return "-";
  const body = n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const cur = currency.trim();
  return cur === "" ? body : cur + " " + body;
}

function inRange(n: number, max: number): boolean {
  return n > 0 && n <= max;
}

function emptyTrip(error: string): TripResult {
  return { error, people: 1, km: 0, amount: 0, amountInUnit: 0, hasPrice: false, cost: 0, perPerson: 0, perKm: 0, perMile: 0 };
}

function emptyCompare(error: string): CompareResult {
  return {
    error,
    km: 0,
    amountA: 0,
    amountB: 0,
    hasPrice: false,
    costA: 0,
    costB: 0,
    per100A: 0,
    per100B: 0,
    saving: 0,
    percent: 0,
    better: "same",
  };
}

export function computeTrip(
  distance: string,
  distUnitId: string,
  cons: string,
  consUnitId: string,
  price: string,
  volUnitId: string,
  people: string,
  roundTrip: boolean
): TripResult {
  const d = parseNumber(distance);
  if (!inRange(d, MAX_VALUE)) return emptyTrip("distance");
  const c = parseNumber(cons);
  if (!inRange(c, MAX_VALUE)) return emptyTrip("consumption");
  let p = 0;
  let hasPrice = false;
  if (price.trim() !== "") {
    p = parseNumber(price);
    if (!(p >= 0 && p <= MAX_VALUE)) return emptyTrip("price");
    hasPrice = true;
  }
  const n = people.trim() === "" ? 1 : parseNumber(people);
  if (!(n >= 1 && n <= MAX_PEOPLE && Math.floor(n) === n)) return emptyTrip("people");
  const km = d * distanceFactor(distUnitId) * (roundTrip ? 2 : 1);
  const base = toBase(unitById(consUnitId), c);
  const vol = volumeById(volUnitId);
  const amount = (base * km) / 100;
  const amountInUnit = amount / vol.per;
  const cost = hasPrice ? amountInUnit * p : 0;
  return {
    error: "",
    people: n,
    km,
    amount,
    amountInUnit,
    hasPrice,
    cost,
    perPerson: cost / n,
    perKm: cost / km,
    perMile: cost / (km / KM_PER_MILE),
  };
}

export function computeRange(tank: string, volUnitId: string, cons: string, consUnitId: string): RangeResult {
  const t = parseNumber(tank);
  if (!inRange(t, MAX_VALUE)) return { error: "tank", km: 0, miles: 0 };
  const c = parseNumber(cons);
  if (!inRange(c, MAX_VALUE)) return { error: "consumption", km: 0, miles: 0 };
  const base = toBase(unitById(consUnitId), c);
  const vol = volumeById(volUnitId);
  const km = ((t * vol.per) / base) * 100;
  return { error: "", km, miles: km / KM_PER_MILE };
}

export function computeCompare(
  yearly: string,
  distUnitId: string,
  consA: string,
  consB: string,
  consUnitId: string,
  price: string,
  volUnitId: string
): CompareResult {
  const y = parseNumber(yearly);
  if (!inRange(y, MAX_VALUE)) return emptyCompare("yearly");
  const a = parseNumber(consA);
  if (!inRange(a, MAX_VALUE)) return emptyCompare("consumption");
  const b = parseNumber(consB);
  if (!inRange(b, MAX_VALUE)) return emptyCompare("consumptionB");
  let p = 0;
  let hasPrice = false;
  if (price.trim() !== "") {
    p = parseNumber(price);
    if (!(p >= 0 && p <= MAX_VALUE)) return emptyCompare("price");
    hasPrice = true;
  }
  const unit = unitById(consUnitId);
  const vol = volumeById(volUnitId);
  const km = y * distanceFactor(distUnitId);
  const amountA = (toBase(unit, a) * km) / 100 / vol.per;
  const amountB = (toBase(unit, b) * km) / 100 / vol.per;
  const costA = hasPrice ? amountA * p : 0;
  const costB = hasPrice ? amountB * p : 0;
  const hi = Math.max(amountA, amountB);
  const diff = Math.abs(amountA - amountB);
  const same = diff <= hi * 1e-9;
  const better = same ? "same" : amountA > amountB ? "b" : "a";
  return {
    error: "",
    km,
    amountA,
    amountB,
    hasPrice,
    costA,
    costB,
    per100A: hasPrice ? (costA / km) * 100 : 0,
    per100B: hasPrice ? (costB / km) * 100 : 0,
    saving: Math.abs(costA - costB),
    percent: hi > 0 ? (diff / hi) * 100 : 0,
    better,
  };
}

function validUnit(id: string, family: string, fallback: string): string {
  return ECONOMY_UNITS.some((u) => u.id === id && u.family === family) ? id : fallback;
}

function validVolume(id: string, family: string, fallback: string): string {
  return VOLUME_UNITS.some((v) => v.id === id && v.family === family) ? id : fallback;
}

export function loadSettings(): FuelSettings {
  const out: FuelSettings = { ...DEFAULT_SETTINGS };
  try {
    const text = window.localStorage.getItem(SETTINGS_KEY);
    if (text === null) return out;
    const raw = JSON.parse(text) as { [key: string]: unknown };
    const pick = (key: string): string => {
      const v = raw[key];
      return typeof v === "string" ? v : "";
    };
    const family = pick("family");
    out.family = FAMILY_IDS.includes(family) ? family : "fuel";
    const d = unitDefaults(out.family);
    out.fromUnit = validUnit(pick("fromUnit"), out.family, d.fromUnit);
    out.toUnit = validUnit(pick("toUnit"), out.family, d.toUnit);
    out.consUnit = validUnit(pick("consUnit"), out.family, d.consUnit);
    out.volUnit = validVolume(pick("volUnit"), out.family, d.volUnit);
    const tab = pick("tab");
    out.tab = TAB_IDS.includes(tab) ? tab : "convert";
    const dist = pick("distUnit");
    out.distUnit = DISTANCE_IDS.includes(dist) ? dist : "km";
    out.currency = pick("currency").slice(0, 6);
    return out;
  } catch {
    return out;
  }
}

export function saveSettings(settings: FuelSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* storage may be full or blocked */
  }
}
