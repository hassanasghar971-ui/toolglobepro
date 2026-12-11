export interface Profile {
  units: string;
  sex: string;
  scale: string;
  activity: string;
  goal: string;
  pace: string;
  age: string;
  heightCm: string;
  heightFt: string;
  heightIn: string;
  weight: string;
  waist: string;
  neck: string;
  hip: string;
}

export interface Settings {
  units: string;
  sex: string;
  scale: string;
  activity: string;
  goal: string;
  pace: string;
}

export interface Choice {
  key: string;
  label: string;
  factor: number;
}

export interface IdealItem {
  name: string;
  kg: number;
}

export interface LogEntry {
  date: string;
  weightKg: number;
  bmi: number;
  label: string;
  bodyFat: number;
  calories: number;
}

export interface Report {
  ok: boolean;
  missing: boolean;
  errors: string[];
  notes: string[];
  heightCm: number;
  weightKg: number;
  bmi: number;
  bmiLabel: string;
  rangeLow: number;
  rangeHigh: number;
  rangeAction: string;
  rangeAmountKg: number;
  bmr: number;
  tdee: number;
  target: number;
  delta: number;
  floored: boolean;
  weeks: number;
  protein: number;
  carbs: number;
  fat: number;
  hasBodyFat: boolean;
  bodyFat: number;
  bodyFatLabel: string;
  fatMassKg: number;
  leanMassKg: number;
  ideal: IdealItem[];
}

interface Band {
  upTo: number;
  label: string;
}

export const SETTINGS_KEY = "tgp-health-calc-settings";
export const LOG_KEY = "tgp-health-calc-log";
export const MAX_LOG = 100;
export const LB_PER_KG = 2.20462262185;
export const CM_PER_IN = 2.54;

export const ACTIVITIES: Choice[] = [
  { key: "sedentary", label: "Sedentary: desk job, little exercise", factor: 1.2 },
  { key: "light", label: "Light: exercise 1 to 3 days a week", factor: 1.375 },
  { key: "moderate", label: "Moderate: exercise 3 to 5 days a week", factor: 1.55 },
  { key: "active", label: "Very active: hard exercise 6 to 7 days a week", factor: 1.725 },
  { key: "extra", label: "Extra active: physical job plus training", factor: 1.9 },
];

export const PACES: Choice[] = [
  { key: "0.25", label: "Gentle", factor: 0.25 },
  { key: "0.5", label: "Steady", factor: 0.5 },
  { key: "0.75", label: "Faster", factor: 0.75 },
];

export const DEFAULT_PROFILE: Profile = {
  units: "metric",
  sex: "male",
  scale: "who",
  activity: "light",
  goal: "maintain",
  pace: "0.5",
  age: "",
  heightCm: "",
  heightFt: "",
  heightIn: "",
  weight: "",
  waist: "",
  neck: "",
  hip: "",
};

export const DEFAULT_SETTINGS: Settings = {
  units: "metric",
  sex: "male",
  scale: "who",
  activity: "light",
  goal: "maintain",
  pace: "0.5",
};

export const EMPTY_REPORT: Report = {
  ok: false,
  missing: false,
  errors: [],
  notes: [],
  heightCm: 0,
  weightKg: 0,
  bmi: 0,
  bmiLabel: "",
  rangeLow: 0,
  rangeHigh: 0,
  rangeAction: "in",
  rangeAmountKg: 0,
  bmr: 0,
  tdee: 0,
  target: 0,
  delta: 0,
  floored: false,
  weeks: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  hasBodyFat: false,
  bodyFat: 0,
  bodyFatLabel: "",
  fatMassKg: 0,
  leanMassKg: 0,
  ideal: [],
};

const BANDS_WHO: Band[] = [
  { upTo: 16, label: "Severe thinness" },
  { upTo: 17, label: "Moderate thinness" },
  { upTo: 18.5, label: "Mild thinness" },
  { upTo: 25, label: "Healthy weight" },
  { upTo: 30, label: "Overweight" },
  { upTo: 35, label: "Obesity class I" },
  { upTo: 40, label: "Obesity class II" },
  { upTo: 1000, label: "Obesity class III" },
];

const BANDS_ASIAN: Band[] = [
  { upTo: 18.5, label: "Underweight" },
  { upTo: 23, label: "Healthy weight" },
  { upTo: 25, label: "Overweight (at risk)" },
  { upTo: 30, label: "Obesity class I" },
  { upTo: 1000, label: "Obesity class II" },
];

const BF_MALE: Band[] = [
  { upTo: 6, label: "Essential fat" },
  { upTo: 14, label: "Athletic" },
  { upTo: 18, label: "Fit" },
  { upTo: 25, label: "Average" },
  { upTo: 1000, label: "Above average" },
];

const BF_FEMALE: Band[] = [
  { upTo: 14, label: "Essential fat" },
  { upTo: 21, label: "Athletic" },
  { upTo: 25, label: "Fit" },
  { upTo: 32, label: "Average" },
  { upTo: 1000, label: "Above average" },
];

function bandFor(bands: Band[], value: number): string {
  for (const band of bands) {
    if (value < band.upTo) {
      return band.label;
    }
  }
  const last = bands[bands.length - 1];
  return last ? last.label : "";
}

function pick(value: unknown, allowed: string[], fallback: string): string {
  return typeof value === "string" && allowed.includes(value) ? value : fallback;
}

export function toNum(text: string): number {
  const t = text.trim().replace(",", ".");
  if (t === "") {
    return NaN;
  }
  if (!/^\d*\.?\d*$/.test(t)) {
    return NaN;
  }
  return Number(t);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function fmt1(value: number): string {
  return round1(value).toFixed(1);
}

export function fmtInt(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

export function formatWeight(kg: number, units: string): string {
  return units === "metric" ? fmt1(kg) + " kg" : fmt1(kg * LB_PER_KG) + " lb";
}

export function formatWeightBoth(kg: number): string {
  return fmt1(kg) + " kg (" + fmt1(kg * LB_PER_KG) + " lb)";
}

export function formatRange(lowKg: number, highKg: number): string {
  return (
    fmt1(lowKg) +
    " to " +
    fmt1(highKg) +
    " kg (" +
    fmt1(lowKg * LB_PER_KG) +
    " to " +
    fmt1(highKg * LB_PER_KG) +
    " lb)"
  );
}

export function formatHeightBoth(cm: number): string {
  const totalIn = cm / CM_PER_IN;
  let ft = Math.floor(totalIn / 12);
  let inch = round1(totalIn - ft * 12);
  if (inch >= 12) {
    ft += 1;
    inch = 0;
  }
  return fmt1(cm) + " cm (" + ft + " ft " + inch + " in)";
}

function convertText(text: string, factor: number): string {
  const v = toNum(text);
  return Number.isFinite(v) ? String(round1(v * factor)) : "";
}

export function convertProfile(p: Profile, to: string): Profile {
  if (p.units === to) {
    return p;
  }
  const next: Profile = { ...p, units: to };
  if (to === "imperial") {
    const cm = toNum(p.heightCm);
    if (Number.isFinite(cm)) {
      const totalIn = cm / CM_PER_IN;
      let ft = Math.floor(totalIn / 12);
      let inch = round1(totalIn - ft * 12);
      if (inch >= 12) {
        ft += 1;
        inch = 0;
      }
      next.heightFt = String(ft);
      next.heightIn = String(inch);
    } else {
      next.heightFt = "";
      next.heightIn = "";
    }
    next.weight = convertText(p.weight, LB_PER_KG);
    next.waist = convertText(p.waist, 1 / CM_PER_IN);
    next.neck = convertText(p.neck, 1 / CM_PER_IN);
    next.hip = convertText(p.hip, 1 / CM_PER_IN);
  } else {
    const feet = toNum(p.heightFt);
    const inchRaw = toNum(p.heightIn);
    const inch = Number.isFinite(inchRaw) ? inchRaw : 0;
    if (Number.isFinite(feet)) {
      next.heightCm = String(round1((feet * 12 + inch) * CM_PER_IN));
    } else {
      next.heightCm = "";
    }
    next.weight = convertText(p.weight, 1 / LB_PER_KG);
    next.waist = convertText(p.waist, CM_PER_IN);
    next.neck = convertText(p.neck, CM_PER_IN);
    next.hip = convertText(p.hip, CM_PER_IN);
  }
  return next;
}

export function exampleProfile(base: Profile): Profile {
  const metric: Profile = {
    ...base,
    units: "metric",
    sex: "male",
    age: "30",
    heightCm: "175",
    heightFt: "",
    heightIn: "",
    weight: "82",
    waist: "90",
    neck: "38",
    hip: "",
  };
  return convertProfile(metric, base.units);
}

export function calculate(p: Profile): Report {
  const errors: string[] = [];
  const notes: string[] = [];
  const metric = p.units === "metric";
  const male = p.sex === "male";
  let missing = false;

  let age = NaN;
  if (p.age.trim() === "") {
    missing = true;
  } else {
    age = toNum(p.age);
    if (!Number.isFinite(age)) {
      errors.push("Age must be a number, like 30.");
    } else if (age < 18) {
      errors.push(
        "This calculator is for adults aged 18 to 100. Children and teens need age-based growth charts, so please ask a doctor.",
      );
    } else if (age > 100) {
      errors.push("Please enter an age from 18 to 100.");
    }
  }

  let heightCm = NaN;
  const heightText = metric ? p.heightCm : p.heightFt;
  if (heightText.trim() === "") {
    missing = true;
  } else {
    if (metric) {
      heightCm = toNum(p.heightCm);
    } else {
      const feet = toNum(p.heightFt);
      const inches = p.heightIn.trim() === "" ? 0 : toNum(p.heightIn);
      heightCm = (feet * 12 + inches) * CM_PER_IN;
    }
    if (!Number.isFinite(heightCm)) {
      errors.push("Height must be numbers only.");
    } else {
      const outside = heightCm < 100 ? true : heightCm > 250;
      if (outside) {
        errors.push("Height should be between 100 and 250 cm (3 ft 3 in to 8 ft 2 in).");
      }
    }
  }

  let weightKg = NaN;
  if (p.weight.trim() === "") {
    missing = true;
  } else {
    const raw = toNum(p.weight);
    weightKg = metric ? raw : raw / LB_PER_KG;
    if (!Number.isFinite(weightKg)) {
      errors.push("Weight must be numbers only.");
    } else {
      const outside = weightKg < 25 ? true : weightKg > 400;
      if (outside) {
        errors.push(
          metric
            ? "Weight should be between 25 and 400 kg."
            : "Weight should be between 55 and 880 lb.",
        );
      }
    }
  }

  if (errors.length > 0) {
    return { ...EMPTY_REPORT, missing, errors };
  }
  if (missing) {
    return { ...EMPTY_REPORT, missing: true };
  }

  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const asian = p.scale === "asian";
  const bmiLabel = bandFor(asian ? BANDS_ASIAN : BANDS_WHO, round1(bmi));
  const highBmi = asian ? 22.9 : 24.9;
  const rangeLow = 18.5 * heightM * heightM;
  const rangeHigh = highBmi * heightM * heightM;
  let rangeAction = "in";
  let rangeAmountKg = 0;
  if (weightKg > rangeHigh) {
    rangeAction = "lose";
    rangeAmountKg = weightKg - rangeHigh;
  } else if (weightKg < rangeLow) {
    rangeAction = "gain";
    rangeAmountKg = rangeLow - weightKg;
  }

  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (male ? 5 : -161);
  const activity = ACTIVITIES.find((a) => a.key === p.activity);
  const tdee = bmr * (activity ? activity.factor : 1.375);
  const goal = p.goal === "lose" ? "lose" : p.goal === "gain" ? "gain" : "maintain";
  const paceChoice = PACES.find((c) => c.key === p.pace);
  const pace = paceChoice ? paceChoice.factor : 0.5;
  let delta = 0;
  if (goal === "lose") {
    delta = -pace * 1100;
  }
  if (goal === "gain") {
    delta = pace * 1100;
  }
  let target = tdee + delta;
  let floored = false;
  if (goal === "lose") {
    const floorCal = male ? 1500 : 1200;
    const safe = Math.min(tdee, floorCal);
    if (target < safe) {
      target = safe;
      floored = true;
      notes.push(
        "To stay above a safe minimum of " +
          fmtInt(floorCal) +
          " calories, the target was raised. Choose a gentler pace, or ask a health professional for advice.",
      );
    }
  }

  if (goal === "lose" && rangeAction === "gain") {
    notes.push(
      "Your BMI is already below the healthy range, so weight loss is not usually advised. Please talk to a health professional before cutting calories.",
    );
  }
  if (goal === "gain" && rangeAction === "lose") {
    notes.push(
      "Your BMI is already above the healthy range, so weight gain is not usually advised. Please talk to a health professional first.",
    );
  }

  let weeks = 0;
  if (goal === "lose" && rangeAction === "lose") {
    const actual = (tdee - target) / 1100;
    if (actual > 0.01) {
      weeks = Math.max(1, Math.round(rangeAmountKg / actual));
    }
  }
  if (goal === "gain" && rangeAction === "gain") {
    const actual = (target - tdee) / 1100;
    if (actual > 0.01) {
      weeks = Math.max(1, Math.round(rangeAmountKg / actual));
    }
  }
  if (weeks > 520) {
    weeks = 0;
  }

  const protein = Math.round((target * 0.25) / 4);
  const carbs = Math.round((target * 0.45) / 4);
  const fat = Math.round((target * 0.3) / 9);

  let hasBodyFat = false;
  let bodyFat = 0;
  let bodyFatLabel = "";
  let fatMassKg = 0;
  let leanMassKg = 0;
  const waistGiven = p.waist.trim() !== "";
  const neckGiven = p.neck.trim() !== "";
  const hipGiven = !male && p.hip.trim() !== "";
  const filled = (waistGiven ? 1 : 0) + (neckGiven ? 1 : 0) + (hipGiven ? 1 : 0);
  const needed = male ? 2 : 3;
  if (filled > 0) {
    if (filled < needed) {
      notes.push(
        "Body fat needs " +
          (male ? "waist and neck" : "waist, neck and hip") +
          " measurements. Fill in the rest to see it.",
      );
    } else {
      const toCm = (text: string) => {
        const v = toNum(text);
        return metric ? v : v * CM_PER_IN;
      };
      const waist = toCm(p.waist);
      const neck = toCm(p.neck);
      const hip = male ? 0 : toCm(p.hip);
      let problem = "";
      if (!Number.isFinite(waist)) {
        problem = "waist must be numbers only.";
      } else if (!Number.isFinite(neck)) {
        problem = "neck must be numbers only.";
      } else if (!male && !Number.isFinite(hip)) {
        problem = "hip must be numbers only.";
      } else if (waist < 40 ? true : waist > 250) {
        problem = "waist looks out of range (about 40 to 250 cm, or 16 to 98 in).";
      } else if (neck < 20 ? true : neck > 80) {
        problem = "neck looks out of range (about 20 to 80 cm, or 8 to 31 in).";
      } else if (!male && (hip < 50 ? true : hip > 250)) {
        problem = "hip looks out of range (about 50 to 250 cm, or 20 to 98 in).";
      } else if (male && waist <= neck) {
        problem = "the waist must be bigger than the neck.";
      } else if (!male && waist + hip <= neck) {
        problem = "the waist plus hip must be bigger than the neck.";
      }
      if (problem === "") {
        const value = male
          ? 495 /
              (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(heightCm)) -
            450
          : 495 /
              (1.29579 -
                0.35004 * Math.log10(waist + hip - neck) +
                0.221 * Math.log10(heightCm)) -
            450;
        const sane = Number.isFinite(value) ? (value >= 2 ? value <= 65 : false) : false;
        if (sane) {
          hasBodyFat = true;
          bodyFat = value;
          bodyFatLabel = bandFor(male ? BF_MALE : BF_FEMALE, round1(value));
          fatMassKg = (weightKg * value) / 100;
          leanMassKg = weightKg - fatMassKg;
        } else {
          problem = "the estimate came out outside a sensible range, so please measure again.";
        }
      }
      if (problem !== "") {
        notes.push("Body fat was skipped: " + problem);
      }
    }
  }

  const over = Math.max(0, heightCm / CM_PER_IN - 60);
  const ideal: IdealItem[] = [
    { name: "Devine", kg: (male ? 50 : 45.5) + 2.3 * over },
    { name: "Robinson", kg: (male ? 52 : 49) + (male ? 1.9 : 1.7) * over },
    { name: "Miller", kg: (male ? 56.2 : 53.1) + (male ? 1.41 : 1.36) * over },
    { name: "Hamwi", kg: (male ? 48 : 45.5) + (male ? 2.7 : 2.2) * over },
  ];

  return {
    ok: true,
    missing: false,
    errors: [],
    notes,
    heightCm,
    weightKg,
    bmi,
    bmiLabel,
    rangeLow,
    rangeHigh,
    rangeAction,
    rangeAmountKg,
    bmr,
    tdee,
    target,
    delta,
    floored,
    weeks,
    protein,
    carbs,
    fat,
    hasBodyFat,
    bodyFat,
    bodyFatLabel,
    fatMassKg,
    leanMassKg,
    ideal,
  };
}

export function buildSummary(p: Profile, r: Report): string {
  if (!r.ok) {
    return "";
  }
  const lines: string[] = [];
  lines.push("ToolGlobe Pro health summary");
  lines.push("");
  lines.push((p.sex === "male" ? "Male" : "Female") + ", age " + p.age.trim());
  lines.push("Height: " + formatHeightBoth(r.heightCm));
  lines.push("Weight: " + formatWeightBoth(r.weightKg));
  lines.push(
    "BMI: " + fmt1(r.bmi) + " (" + r.bmiLabel + ", " + (p.scale === "asian" ? "Asian" : "WHO") + " scale)",
  );
  lines.push("Healthy weight range: " + formatRange(r.rangeLow, r.rangeHigh));
  if (r.rangeAction === "lose") {
    lines.push("To reach the range: lose about " + formatWeightBoth(r.rangeAmountKg));
  }
  if (r.rangeAction === "gain") {
    lines.push("To reach the range: gain about " + formatWeightBoth(r.rangeAmountKg));
  }
  lines.push("");
  const goalWord = p.goal === "lose" ? "lose weight" : p.goal === "gain" ? "gain weight" : "maintain weight";
  lines.push("Resting calories (BMR): " + fmtInt(r.bmr) + " a day");
  lines.push("Maintenance calories: " + fmtInt(r.tdee) + " a day");
  lines.push("Daily target to " + goalWord + ": " + fmtInt(r.target) + " calories");
  lines.push(
    "Protein " + r.protein + " g, carbs " + r.carbs + " g, fat " + r.fat + " g",
  );
  if (r.weeks > 0) {
    lines.push("Estimated time to reach the healthy range: about " + r.weeks + " weeks");
  }
  if (r.hasBodyFat) {
    lines.push("");
    lines.push("Body fat (US Navy method): " + fmt1(r.bodyFat) + "% (" + r.bodyFatLabel + ")");
    lines.push("Fat mass " + fmt1(r.fatMassKg) + " kg, lean mass " + fmt1(r.leanMassKg) + " kg");
  }
  lines.push("");
  lines.push("Ideal weight estimates:");
  for (const item of r.ideal) {
    lines.push(item.name + ": " + formatWeightBoth(item.kg));
  }
  lines.push("");
  lines.push("These are estimates for adults, not medical advice.");
  return lines.join("\n") + "\n";
}

export function makeLogEntry(r: Report, date: string): LogEntry {
  return {
    date,
    weightKg: round1(r.weightKg),
    bmi: round1(r.bmi),
    label: r.bmiLabel,
    bodyFat: r.hasBodyFat ? round1(r.bodyFat) : -1,
    calories: Math.round(r.target),
  };
}

function csvText(text: string): string {
  const first = text.charAt(0);
  const risky = first !== "" && "=+-@".includes(first);
  const safe = risky ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export function buildCsv(items: LogEntry[]): string {
  const head = "date,weight_kg,weight_lb,bmi,category,body_fat_percent,daily_calories";
  const rows = items.map((e) =>
    [
      e.date,
      e.weightKg.toFixed(1),
      (e.weightKg * LB_PER_KG).toFixed(1),
      e.bmi.toFixed(1),
      csvText(e.label),
      e.bodyFat < 0 ? "" : e.bodyFat.toFixed(1),
      String(e.calories),
    ].join(","),
  );
  return [head].concat(rows).join("\r\n") + "\r\n";
}

export function cleanSettings(raw: unknown): Settings {
  if (raw === null) {
    return DEFAULT_SETTINGS;
  }
  if (typeof raw !== "object") {
    return DEFAULT_SETTINGS;
  }
  const obj = raw as { [key: string]: unknown };
  return {
    units: pick(obj.units, ["metric", "imperial"], "metric"),
    sex: pick(obj.sex, ["male", "female"], "male"),
    scale: pick(obj.scale, ["who", "asian"], "who"),
    activity: pick(
      obj.activity,
      ACTIVITIES.map((a) => a.key),
      "light",
    ),
    goal: pick(obj.goal, ["maintain", "lose", "gain"], "maintain"),
    pace: pick(
      obj.pace,
      PACES.map((c) => c.key),
      "0.5",
    ),
  };
}

export function cleanLog(raw: unknown): LogEntry[] {
  const out: LogEntry[] = [];
  if (!Array.isArray(raw)) {
    return out;
  }
  for (const item of raw) {
    if (item === null) continue;
    if (typeof item !== "object") continue;
    const o = item as { [key: string]: unknown };
    if (typeof o.date !== "string") continue;
    if (typeof o.label !== "string") continue;
    if (typeof o.weightKg !== "number") continue;
    if (typeof o.bmi !== "number") continue;
    if (typeof o.bodyFat !== "number") continue;
    if (typeof o.calories !== "number") continue;
    if (!Number.isFinite(o.weightKg)) continue;
    if (!Number.isFinite(o.bmi)) continue;
    if (!Number.isFinite(o.bodyFat)) continue;
    if (!Number.isFinite(o.calories)) continue;
    out.push({
      date: o.date.slice(0, 10),
      weightKg: o.weightKg,
      bmi: o.bmi,
      label: o.label.slice(0, 40),
      bodyFat: o.bodyFat,
      calories: o.calories,
    });
  }
  return out.slice(0, MAX_LOG);
}
