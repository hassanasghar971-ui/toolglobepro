export const SETTINGS_KEY = "tgp-cooking-settings";
export const CUP_ML = 236.588;
export const OUNCE_G = 28.3495;
export const FL_OZ_ML = 29.5735;
export const MAX_RECIPE_CHARS = 20000;
export const MAX_RECIPE_LINES = 300;

export type UnitDef = {
  id: string;
  name: string;
  label: string;
  plural: string;
  kind: string;
  factor: number;
};

export const UNITS: UnitDef[] = [
  { id: "cup", name: "Cup (US, 236.6 ml)", label: "cup", plural: "cups", kind: "volume", factor: CUP_ML },
  { id: "tbsp", name: "Tablespoon (US, 14.8 ml)", label: "tbsp", plural: "tbsp", kind: "volume", factor: 14.7868 },
  { id: "tsp", name: "Teaspoon (US, 4.9 ml)", label: "tsp", plural: "tsp", kind: "volume", factor: 4.92892 },
  { id: "floz", name: "Fluid ounce (US)", label: "fl oz", plural: "fl oz", kind: "volume", factor: FL_OZ_ML },
  { id: "pint", name: "Pint (US)", label: "pint", plural: "pints", kind: "volume", factor: 473.176 },
  { id: "quart", name: "Quart (US)", label: "quart", plural: "quarts", kind: "volume", factor: 946.353 },
  { id: "gallon", name: "Gallon (US)", label: "gallon", plural: "gallons", kind: "volume", factor: 3785.41 },
  { id: "ml", name: "Milliliter (ml)", label: "ml", plural: "ml", kind: "volume", factor: 1 },
  { id: "l", name: "Liter (l)", label: "l", plural: "l", kind: "volume", factor: 1000 },
  { id: "cupm", name: "Metric cup (250 ml)", label: "metric cup", plural: "metric cups", kind: "volume", factor: 250 },
  { id: "tbspm", name: "Metric tablespoon (15 ml)", label: "metric tbsp", plural: "metric tbsp", kind: "volume", factor: 15 },
  { id: "tspm", name: "Metric teaspoon (5 ml)", label: "metric tsp", plural: "metric tsp", kind: "volume", factor: 5 },
  { id: "flozuk", name: "Fluid ounce (UK)", label: "UK fl oz", plural: "UK fl oz", kind: "volume", factor: 28.4131 },
  { id: "pintuk", name: "Pint (UK)", label: "UK pint", plural: "UK pints", kind: "volume", factor: 568.261 },
  { id: "g", name: "Gram (g)", label: "g", plural: "g", kind: "weight", factor: 1 },
  { id: "kg", name: "Kilogram (kg)", label: "kg", plural: "kg", kind: "weight", factor: 1000 },
  { id: "oz", name: "Ounce (oz)", label: "oz", plural: "oz", kind: "weight", factor: OUNCE_G },
  { id: "lb", name: "Pound (lb)", label: "lb", plural: "lb", kind: "weight", factor: 453.592 },
];

export const ALSO_UNITS = ["g", "kg", "oz", "lb", "ml", "l", "cup", "tbsp", "tsp", "floz"];

export type Ingredient = {
  id: string;
  name: string;
  gPerCup: number;
  keys: string[];
};

export const INGREDIENTS: Ingredient[] = [
  { id: "flour", name: "All-purpose flour", gPerCup: 125, keys: ["all-purpose flour", "all purpose flour", "plain flour", "ap flour", "flour"] },
  { id: "breadflour", name: "Bread flour", gPerCup: 127, keys: ["bread flour", "strong flour"] },
  { id: "wheat", name: "Whole wheat flour", gPerCup: 120, keys: ["whole wheat flour", "whole-wheat flour", "wholemeal flour"] },
  { id: "sugar", name: "Granulated sugar", gPerCup: 200, keys: ["granulated sugar", "caster sugar", "white sugar", "sugar"] },
  { id: "brown", name: "Brown sugar (packed)", gPerCup: 213, keys: ["brown sugar"] },
  { id: "powdered", name: "Powdered sugar", gPerCup: 120, keys: ["powdered sugar", "icing sugar", "confectioners sugar"] },
  { id: "butter", name: "Butter", gPerCup: 227, keys: ["butter"] },
  { id: "oil", name: "Vegetable oil", gPerCup: 218, keys: ["vegetable oil", "canola oil", "sunflower oil", "cooking oil", "oil"] },
  { id: "olive", name: "Olive oil", gPerCup: 216, keys: ["olive oil"] },
  { id: "water", name: "Water", gPerCup: 237, keys: ["water"] },
  { id: "milk", name: "Milk (whole)", gPerCup: 245, keys: ["milk"] },
  { id: "cream", name: "Heavy cream", gPerCup: 238, keys: ["heavy cream", "double cream", "whipping cream", "heavy whipping cream"] },
  { id: "sourcream", name: "Sour cream", gPerCup: 230, keys: ["sour cream", "soured cream"] },
  { id: "yogurt", name: "Yogurt (plain)", gPerCup: 245, keys: ["yogurt", "yoghurt"] },
  { id: "creamcheese", name: "Cream cheese", gPerCup: 232, keys: ["cream cheese"] },
  { id: "honey", name: "Honey", gPerCup: 340, keys: ["honey"] },
  { id: "maple", name: "Maple syrup", gPerCup: 312, keys: ["maple syrup"] },
  { id: "cocoa", name: "Cocoa powder", gPerCup: 85, keys: ["cocoa powder", "cocoa"] },
  { id: "cornstarch", name: "Cornstarch", gPerCup: 120, keys: ["cornstarch", "corn starch", "cornflour"] },
  { id: "cornmeal", name: "Cornmeal", gPerCup: 138, keys: ["cornmeal"] },
  { id: "oats", name: "Rolled oats", gPerCup: 90, keys: ["rolled oats", "porridge oats", "oats"] },
  { id: "rice", name: "White rice (uncooked)", gPerCup: 185, keys: ["rice"] },
  { id: "salt", name: "Table salt", gPerCup: 288, keys: ["table salt", "salt"] },
  { id: "bakingpowder", name: "Baking powder", gPerCup: 192, keys: ["baking powder"] },
  { id: "bakingsoda", name: "Baking soda", gPerCup: 221, keys: ["baking soda", "bicarbonate of soda", "bicarb"] },
  { id: "chips", name: "Chocolate chips", gPerCup: 170, keys: ["chocolate chips", "chocolate chunks"] },
  { id: "pb", name: "Peanut butter", gPerCup: 256, keys: ["peanut butter"] },
  { id: "nuts", name: "Chopped nuts", gPerCup: 120, keys: ["chopped nuts", "walnuts", "pecans", "almonds"] },
  { id: "raisins", name: "Raisins", gPerCup: 150, keys: ["raisins", "sultanas"] },
  { id: "coconut", name: "Shredded coconut", gPerCup: 80, keys: ["shredded coconut", "desiccated coconut"] },
  { id: "breadcrumbs", name: "Dry breadcrumbs", gPerCup: 108, keys: ["breadcrumbs", "bread crumbs"] },
  { id: "cheese", name: "Shredded cheese", gPerCup: 113, keys: ["shredded cheese", "grated cheese", "cheddar", "mozzarella", "parmesan"] },
];

export const GAS_MARKS = [
  { mark: "1/4", c: 110, f: 225 },
  { mark: "1/2", c: 120, f: 250 },
  { mark: "1", c: 140, f: 275 },
  { mark: "2", c: 150, f: 300 },
  { mark: "3", c: 160, f: 325 },
  { mark: "4", c: 180, f: 350 },
  { mark: "5", c: 190, f: 375 },
  { mark: "6", c: 200, f: 400 },
  { mark: "7", c: 220, f: 425 },
  { mark: "8", c: 230, f: 450 },
  { mark: "9", c: 240, f: 475 },
];

export const EXAMPLE_RECIPE = [
  "2 1/4 cups all-purpose flour",
  "1 tsp baking soda",
  "1 tsp salt",
  "1 cup butter, softened",
  "3/4 cup granulated sugar",
  "3/4 cup packed brown sugar",
  "2 large eggs",
  "2 tsp vanilla extract",
  "2 cups chocolate chips",
].join("\n");

const VULGAR: Record<string, number> = {
  "\u00bd": 0.5,
  "\u00bc": 0.25,
  "\u00be": 0.75,
  "\u2153": 1 / 3,
  "\u2154": 2 / 3,
  "\u215b": 0.125,
  "\u215c": 0.375,
  "\u215d": 0.625,
  "\u215e": 0.875,
};

const UNIT_ALIASES: Record<string, string> = {
  cup: "cup",
  cups: "cup",
  c: "cup",
  tbsp: "tbsp",
  tbsps: "tbsp",
  tbs: "tbsp",
  tbl: "tbsp",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  tsp: "tsp",
  tsps: "tsp",
  teaspoon: "tsp",
  teaspoons: "tsp",
  pint: "pint",
  pints: "pint",
  pt: "pint",
  quart: "quart",
  quarts: "quart",
  qt: "quart",
  gallon: "gallon",
  gallons: "gallon",
  gal: "gallon",
  ml: "ml",
  milliliter: "ml",
  milliliters: "ml",
  millilitre: "ml",
  millilitres: "ml",
  l: "l",
  liter: "l",
  liters: "l",
  litre: "l",
  litres: "l",
  g: "g",
  gr: "g",
  gram: "g",
  grams: "g",
  kg: "kg",
  kilogram: "kg",
  kilograms: "kg",
  oz: "oz",
  ounce: "oz",
  ounces: "oz",
  lb: "lb",
  lbs: "lb",
  pound: "lb",
  pounds: "lb",
};

export function findUnit(id: string) {
  return UNITS.find((u) => u.id === id);
}

export function findIngredient(id: string) {
  return INGREDIENTS.find((i) => i.id === id);
}

export function densityOf(id: string) {
  const ing = findIngredient(id);
  return ing ? ing.gPerCup / CUP_ML : 0;
}

export function unitText(def: UnitDef, value: number) {
  return Math.abs(value - 1) < 0.005 ? def.label : def.plural;
}

export function convertValue(amount: number, fromId: string, toId: string, density: number) {
  const a = findUnit(fromId);
  const b = findUnit(toId);
  if (!a || !b) {
    return NaN;
  }
  const base = amount * a.factor;
  if (a.kind === b.kind) {
    return base / b.factor;
  }
  if (!(density > 0)) {
    return NaN;
  }
  if (a.kind === "volume") {
    return (base * density) / b.factor;
  }
  return base / density / b.factor;
}

export function formatNumber(n: number) {
  if (!Number.isFinite(n)) {
    return "-";
  }
  const a = Math.abs(n);
  const digits = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : 3;
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function plainNumber(raw: string) {
  let s = raw;
  if (/^\d{1,3}(,\d{3})+$/.test(s)) {
    s = s.replace(/,/g, "");
  } else {
    s = s.replace(",", ".");
  }
  const ok = /^\d+\.?\d*$/.test(s) ? true : /^\.\d+$/.test(s);
  if (!ok) {
    return NaN;
  }
  return Number(s);
}

function parsePart(part: string) {
  if (part.includes("/")) {
    const bits = part.split("/");
    if (bits.length !== 2) {
      return NaN;
    }
    const n = plainNumber(bits[0] ?? "");
    const d = plainNumber(bits[1] ?? "");
    if (Number.isNaN(n)) {
      return NaN;
    }
    if (Number.isNaN(d)) {
      return NaN;
    }
    if (d === 0) {
      return NaN;
    }
    return n / d;
  }
  return plainNumber(part);
}

export function parseAmount(text: string) {
  let s = text.trim();
  if (s.length === 0) {
    return NaN;
  }
  let extra = 0;
  const last = s.charAt(s.length - 1);
  if (Object.prototype.hasOwnProperty.call(VULGAR, last)) {
    extra = VULGAR[last] ?? 0;
    s = s.slice(0, -1).trim();
    if (s.length === 0) {
      return extra;
    }
  }
  const parts = s.split(/\s+/);
  if (parts.length > 2) {
    return NaN;
  }
  if (parts.length === 2 && !(parts[1] ?? "").includes("/")) {
    return NaN;
  }
  let total = 0;
  for (const part of parts) {
    const v = parsePart(part);
    if (Number.isNaN(v)) {
      return NaN;
    }
    total += v;
  }
  return total + extra;
}

const FRACTIONS = [
  { v: 0, t: "" },
  { v: 0.125, t: "1/8" },
  { v: 0.25, t: "1/4" },
  { v: 1 / 3, t: "1/3" },
  { v: 0.375, t: "3/8" },
  { v: 0.5, t: "1/2" },
  { v: 0.625, t: "5/8" },
  { v: 2 / 3, t: "2/3" },
  { v: 0.75, t: "3/4" },
  { v: 0.875, t: "7/8" },
  { v: 1, t: "" },
];

export function kitchenFraction(n: number) {
  if (!Number.isFinite(n) || n <= 0 || n > 1000) {
    return { text: "", exact: false };
  }
  const whole0 = Math.floor(n);
  const frac = n - whole0;
  let bestIdx = 0;
  let bestDiff = 2;
  for (let i = 0; i < FRACTIONS.length; i += 1) {
    const f = FRACTIONS[i];
    if (!f) {
      continue;
    }
    const d = Math.abs(f.v - frac);
    if (d < bestDiff) {
      bestDiff = d;
      bestIdx = i;
    }
  }
  if (bestDiff > 0.02) {
    return { text: "", exact: false };
  }
  const best = FRACTIONS[bestIdx];
  let whole = whole0;
  const t = best ? best.t : "";
  if (best && best.v === 1) {
    whole += 1;
  }
  const text = whole > 0 ? (t === "" ? String(whole) : String(whole) + " " + t) : t;
  if (text === "") {
    return { text: "", exact: false };
  }
  return { text, exact: bestDiff < 0.005 };
}

export function usVolumeText(ml: number) {
  if (!(ml > 0)) {
    return "0 tsp";
  }
  let div = CUP_ML;
  let unit = "cup";
  if (ml < 14.7868) {
    div = 4.92892;
    unit = "tsp";
  } else if (ml < 59.147) {
    div = 14.7868;
    unit = "tbsp";
  }
  const v = ml / div;
  const fr = kitchenFraction(v);
  const word = unit === "cup" && v > 1.02 ? "cups" : unit;
  if (fr.text !== "") {
    return (fr.exact ? "" : "about ") + fr.text + " " + word;
  }
  return formatNumber(v) + " " + word;
}

function gramsText(g: number) {
  if (g >= 1000) {
    return formatNumber(g / 1000) + " kg";
  }
  if (g >= 10) {
    return String(Math.round(g)) + " g";
  }
  return formatNumber(g) + " g";
}

function mlText(ml: number) {
  if (ml >= 1000) {
    return formatNumber(ml / 1000) + " l";
  }
  if (ml >= 10) {
    return String(Math.round(ml)) + " ml";
  }
  return formatNumber(ml) + " ml";
}

function ozText(g: number) {
  const oz = g / OUNCE_G;
  if (oz >= 16) {
    return formatNumber(oz / 16) + " lb";
  }
  return formatNumber(oz) + " oz";
}

function hasWord(text: string, key: string) {
  let idx = text.indexOf(key);
  while (idx !== -1) {
    const before = idx === 0 ? "" : text.charAt(idx - 1);
    const after = text.charAt(idx + key.length);
    const okBefore = before === "" ? true : !/[a-z]/.test(before);
    const okAfter = after === "" ? true : !/[a-z]/.test(after);
    if (okBefore && okAfter) {
      return true;
    }
    idx = text.indexOf(key, idx + 1);
  }
  return false;
}

export function matchIngredient(text: string) {
  const lower = text.toLowerCase();
  let bestId = "";
  let bestLen = 0;
  for (const ing of INGREDIENTS) {
    for (const key of ing.keys) {
      if (key.length > bestLen && hasWord(lower, key)) {
        bestId = ing.id;
        bestLen = key.length;
      }
    }
  }
  return bestId;
}

function cleanWord(w: string) {
  return w.toLowerCase().replace(/[.,;:]+$/, "");
}

function readAmount(tokens: string[]) {
  const none = { amount: NaN, used: 0, glued: "" };
  const first = tokens[0] ?? "";
  const glue = /^(\d*\.?\d+)([A-Za-z]+)$/.exec(first);
  if (glue) {
    return { amount: Number(glue[1] ?? ""), used: 1, glued: glue[2] ?? "" };
  }
  if (!/^[\d.,\/\u00bc\u00bd\u00be\u2153\u2154\u215b\u215c\u215d\u215e]+$/.test(first)) {
    return none;
  }
  const second = tokens[1] ?? "";
  const secondOk = /^\d+\/\d+$/.test(second)
    ? true
    : /^[\u00bc\u00bd\u00be\u2153\u2154\u215b\u215c\u215d\u215e]$/.test(second);
  if (/^\d+$/.test(first) && secondOk) {
    const both = parseAmount(first + " " + second);
    if (!Number.isNaN(both)) {
      return { amount: both, used: 2, glued: "" };
    }
  }
  const single = parseAmount(first);
  if (Number.isNaN(single)) {
    return none;
  }
  return { amount: single, used: 1, glued: "" };
}

export type LineResult = {
  text: string;
  note: string;
  recognised: boolean;
};

export type RecipeResult = {
  lines: LineResult[];
  output: string;
  recognised: number;
  skipped: number;
  truncated: boolean;
};

function convertLine(line: string, target: string): LineResult {
  const keep: LineResult = { text: line, note: "", recognised: false };
  const pm = /^[\s*\u2022-]*/.exec(line);
  const prefix = pm ? pm[0] : "";
  const body = line.slice(prefix.length).trim();
  if (body.length === 0) {
    return keep;
  }
  const tokens = body.split(/\s+/);
  const amt = readAmount(tokens);
  if (!(amt.amount > 0)) {
    return keep;
  }
  let pos = amt.used;
  let unitWord = amt.glued;
  if (unitWord.length === 0) {
    unitWord = tokens[pos] ?? "";
    pos += 1;
  }
  const key = cleanWord(unitWord);
  let unitId = "";
  if (key === "fl") {
    if (cleanWord(tokens[pos] ?? "") === "oz") {
      unitId = "floz";
      pos += 1;
    }
  } else if (Object.prototype.hasOwnProperty.call(UNIT_ALIASES, key)) {
    unitId = UNIT_ALIASES[key] ?? "";
  }
  if (unitId === "") {
    return keep;
  }
  const unit = findUnit(unitId);
  if (!unit) {
    return keep;
  }
  let restTokens = tokens.slice(pos);
  if (restTokens.length > 0 && cleanWord(restTokens[0] ?? "") === "of") {
    restTokens = restTokens.slice(1);
  }
  const rest = restTokens.join(" ");
  const ingId = matchIngredient(rest);
  const density = ingId === "" ? 0 : densityOf(ingId);
  const amount = amt.amount;
  const isVolume = unit.kind === "volume";
  const known = ingId !== "";
  const missing = rest.length === 0 ? "Add the ingredient name to convert to weight." : "No density data for this ingredient.";
  let out = "";
  let note = "";

  if (target === "us") {
    if (isVolume) {
      out = usVolumeText(amount * unit.factor);
    } else if (known) {
      out = usVolumeText(convertValue(amount, unitId, "ml", density));
    } else {
      out = ozText(convertValue(amount, unitId, "g", 0));
      note = missing + " Shown in ounces.";
    }
  } else if (target === "ounces") {
    if (!isVolume) {
      out = ozText(convertValue(amount, unitId, "g", 0));
    } else if (known) {
      out = ozText(convertValue(amount, unitId, "g", density));
    } else {
      out = formatNumber((amount * unit.factor) / FL_OZ_ML) + " fl oz";
      note = missing + " Shown in fluid ounces.";
    }
  } else if (!isVolume) {
    out = gramsText(convertValue(amount, unitId, "g", 0));
  } else if (known) {
    out = gramsText(convertValue(amount, unitId, "g", density));
  } else {
    out = mlText(amount * unit.factor);
    note = missing + " Shown in ml.";
  }

  return {
    text: prefix + out + (rest.length > 0 ? " " + rest : ""),
    note,
    recognised: true,
  };
}

export function convertRecipe(text: string, target: string): RecipeResult {
  const rawLines = text.split(/\r?\n/);
  const limit = Math.min(rawLines.length, MAX_RECIPE_LINES);
  const lines: LineResult[] = [];
  let recognised = 0;
  let skipped = 0;
  for (let i = 0; i < limit; i += 1) {
    const raw = rawLines[i] ?? "";
    const res = convertLine(raw, target);
    lines.push(res);
    if (res.recognised) {
      recognised += 1;
    } else if (raw.trim().length > 0) {
      skipped += 1;
    }
  }
  return {
    lines,
    output: lines.map((l) => l.text).join("\n"),
    recognised,
    skipped,
    truncated: rawLines.length > limit,
  };
}

export function cToF(c: number) {
  return (c * 9) / 5 + 32;
}

export function fToC(f: number) {
  return ((f - 32) * 5) / 9;
}

export type OvenResult = {
  ok: boolean;
  error: string;
  c: number;
  f: number;
  roundC: number;
  roundF: number;
  fanC: number;
  fanF: number;
  gas: string;
  gasExact: boolean;
  usage: string;
};

function ovenUsage(c: number) {
  if (c <= 130) {
    return "Very slow: meringues, drying and keeping food warm.";
  }
  if (c <= 160) {
    return "Slow: custards, slow roasting and rich fruit cakes.";
  }
  if (c <= 180) {
    return "Moderate: most cakes, cookies and casseroles.";
  }
  if (c <= 200) {
    return "Moderately hot: muffins, scones and roast vegetables.";
  }
  if (c <= 220) {
    return "Hot: roasting, bread and puff pastry.";
  }
  if (c <= 250) {
    return "Very hot: pizza, flatbreads and searing.";
  }
  return "Extremely hot: beyond most home ovens.";
}

export function ovenCalc(unit: string, valueText: string, gasMark: string): OvenResult {
  const empty: OvenResult = {
    ok: false,
    error: "",
    c: 0,
    f: 0,
    roundC: 0,
    roundF: 0,
    fanC: 0,
    fanF: 0,
    gas: "",
    gasExact: false,
    usage: "",
  };
  let c = 0;
  let f = 0;
  if (unit === "gas") {
    const g = GAS_MARKS.find((x) => x.mark === gasMark);
    if (!g) {
      return { ...empty, error: "Choose a gas mark." };
    }
    c = g.c;
    f = g.f;
  } else {
    const v = parseAmount(valueText);
    if (Number.isNaN(v)) {
      return { ...empty, error: "Enter the temperature as a number." };
    }
    c = unit === "f" ? fToC(v) : v;
    f = unit === "f" ? v : cToF(v);
    if (c < 50 || c > 400) {
      return {
        ...empty,
        error: "Enter an oven temperature between 50\u00b0C and 400\u00b0C (122\u00b0F to 752\u00b0F).",
      };
    }
  }
  const roundC = Math.round(c / 5) * 5;
  const roundF = Math.round(f / 25) * 25;
  let gas = "";
  let gasExact = false;
  if (c >= 100 && c <= 250) {
    let bestDiff = 1000;
    for (const g of GAS_MARKS) {
      const d = Math.abs(g.c - c);
      if (d < bestDiff) {
        bestDiff = d;
        gas = g.mark;
      }
    }
    gasExact = bestDiff <= 5;
  }
  return {
    ok: true,
    error: "",
    c,
    f,
    roundC,
    roundF,
    fanC: Math.max(roundC - 20, 0),
    fanF: Math.max(roundF - 25, 0),
    gas,
    gasExact,
    usage: ovenUsage(c),
  };
}

export function ovenSummaryText(o: OvenResult) {
  const deg = "\u00b0";
  const gasLine =
    o.gas === ""
      ? "outside the gas mark range"
      : "Gas mark " + o.gas + (o.gasExact ? "" : " (nearest)");
  return [
    "Oven temperature (ToolGlobe Pro)",
    "Celsius: " + formatNumber(o.c) + deg + "C (set " + String(o.roundC) + deg + "C)",
    "Fahrenheit: " + formatNumber(o.f) + deg + "F (set " + String(o.roundF) + deg + "F)",
    "Fan oven: " + String(o.fanC) + deg + "C / " + String(o.fanF) + deg + "F",
    gasLine,
    o.usage,
  ].join("\n");
}

export function gasChartTsv() {
  const lines = ["Gas mark\tCelsius\tFahrenheit"];
  for (const g of GAS_MARKS) {
    lines.push(g.mark + "\t" + String(g.c) + "\t" + String(g.f));
  }
  return lines.join("\n");
}

const REF_AMOUNTS = [
  { label: "1/4 cup", cups: 0.25 },
  { label: "1/3 cup", cups: 1 / 3 },
  { label: "1/2 cup", cups: 0.5 },
  { label: "2/3 cup", cups: 2 / 3 },
  { label: "3/4 cup", cups: 0.75 },
  { label: "1 cup", cups: 1 },
  { label: "1 tbsp", cups: 1 / 16 },
  { label: "1 tsp", cups: 1 / 48 },
];

export type RefRow = {
  label: string;
  grams: number;
  ounces: number;
  ml: number;
};

export function buildReferenceRows(ingredientId: string): RefRow[] {
  const ing = findIngredient(ingredientId);
  const perCup = ing ? ing.gPerCup : 125;
  return REF_AMOUNTS.map((a) => {
    const grams = perCup * a.cups;
    return { label: a.label, grams, ounces: grams / OUNCE_G, ml: a.cups * CUP_ML };
  });
}

export type CupRow = {
  id: string;
  name: string;
  cupG: number;
  cupOz: number;
  tbspG: number;
  tspG: number;
};

export function buildCupChart(): CupRow[] {
  return INGREDIENTS.map((i) => ({
    id: i.id,
    name: i.name,
    cupG: i.gPerCup,
    cupOz: i.gPerCup / OUNCE_G,
    tbspG: i.gPerCup / 16,
    tspG: i.gPerCup / 48,
  }));
}

function csvCell(v: string) {
  if (/[",\r\n]/.test(v)) {
    return "\"" + v.replace(/"/g, "\"\"") + "\"";
  }
  return v;
}

function r2(n: number) {
  return (Math.round(n * 100) / 100).toFixed(2);
}

export function referenceTsv(rows: RefRow[]) {
  const lines = ["Amount\tGrams\tOunces\tMilliliters"];
  for (const r of rows) {
    lines.push([r.label, r2(r.grams), r2(r.ounces), r2(r.ml)].join("\t"));
  }
  return lines.join("\n");
}

export function referenceCsv(rows: RefRow[]) {
  const lines = ["amount,grams,ounces,milliliters"];
  for (const r of rows) {
    lines.push([csvCell(r.label), r2(r.grams), r2(r.ounces), r2(r.ml)].join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

export function cupChartTsv(rows: CupRow[]) {
  const lines = ["Ingredient\t1 cup (g)\t1 cup (oz)\t1 tbsp (g)\t1 tsp (g)"];
  for (const r of rows) {
    lines.push([r.name, r2(r.cupG), r2(r.cupOz), r2(r.tbspG), r2(r.tspG)].join("\t"));
  }
  return lines.join("\n");
}

export function cupChartCsv(rows: CupRow[]) {
  const lines = ["ingredient,cup_grams,cup_ounces,tablespoon_grams,teaspoon_grams"];
  for (const r of rows) {
    lines.push([csvCell(r.name), r2(r.cupG), r2(r.cupOz), r2(r.tbspG), r2(r.tspG)].join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
