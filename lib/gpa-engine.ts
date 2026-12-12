export const SETTINGS_KEY = "tgp-gpa-settings";
export const DRAFT_KEY = "tgp-gpa-draft";

export const TAB_IDS: string[] = ["semester", "cumulative", "convert", "target"];
export const SCALE_IDS: string[] = ["us", "us43", "plain", "uni367", "india10", "custom"];
export const MODE_IDS: string[] = ["toPercent", "fromPercent", "scale"];
export const METHOD_IDS: string[] = ["linear", "x95", "custom"];
export const DECIMAL_CHOICES: number[] = [1, 2, 3];

export const MAX_COURSES = 40;
export const MAX_SEMESTERS = 20;
export const MAX_GRADES = 15;
export const MAX_CREDITS = 100;

export const EXAMPLE_CREDITS: string[] = ["4", "3", "3", "4", "2"];
export const EXAMPLE_GRADES: string[] = ["A-", "B+", "A", "B", "A-"];
export const EXAMPLE_SEM_GPAS: string[] = ["3.5", "3", "3.8"];
export const EXAMPLE_SEM_CREDITS: string[] = ["15", "18", "16"];

export interface GradeDef {
  label: string;
  points: number;
}

export interface CustomGrade {
  label: string;
  points: string;
}

export interface CourseRow {
  id: number;
  name: string;
  credits: string;
  grade: string;
}

export interface SemesterRow {
  id: number;
  name: string;
  gpa: string;
  credits: string;
}

export interface GpaSettings {
  tab: string;
  scale: string;
  custom: CustomGrade[];
  scaleMax: string;
  mode: string;
  method: string;
  multiplier: string;
  decimals: number;
}

export interface GpaDraft {
  rows: CourseRow[];
  prevGpa: string;
  prevCredits: string;
  semesters: SemesterRow[];
  convertValue: string;
  convertTarget: string;
  planCurrent: string;
  planEarned: string;
  planNext: string;
  planGoal: string;
}

export interface SemesterResult {
  gpa: number;
  credits: number;
  points: number;
  counted: number;
  ungraded: number;
  badCreditRows: number[];
  badGradeRows: number[];
}

export interface CumulativeResult {
  cgpa: number;
  credits: number;
  points: number;
  counted: number;
  badRows: number[];
  aboveMax: number[];
}

export interface PlanResult {
  needed: number;
  best: number;
  worst: number;
  total: number;
}

function g(label: string, points: number): GradeDef {
  return { label, points };
}

const US_GRADES: GradeDef[] = [
  g("A+", 4),
  g("A", 4),
  g("A-", 3.7),
  g("B+", 3.3),
  g("B", 3),
  g("B-", 2.7),
  g("C+", 2.3),
  g("C", 2),
  g("C-", 1.7),
  g("D+", 1.3),
  g("D", 1),
  g("D-", 0.7),
  g("F", 0),
];

const US43_GRADES: GradeDef[] = [g("A+", 4.3)].concat(US_GRADES.slice(1));

const PLAIN_GRADES: GradeDef[] = [g("A", 4), g("B", 3), g("C", 2), g("D", 1), g("F", 0)];

const UNI_GRADES: GradeDef[] = [
  g("A", 4),
  g("A-", 3.67),
  g("B+", 3.33),
  g("B", 3),
  g("B-", 2.67),
  g("C+", 2.33),
  g("C", 2),
  g("C-", 1.67),
  g("D+", 1.33),
  g("D", 1),
  g("F", 0),
];

const INDIA_GRADES: GradeDef[] = [
  g("O", 10),
  g("A+", 9),
  g("A", 8),
  g("B+", 7),
  g("B", 6),
  g("C", 5),
  g("P", 4),
  g("F", 0),
];

export const SCALES: { [key: string]: GradeDef[] } = {
  us: US_GRADES,
  us43: US43_GRADES,
  plain: PLAIN_GRADES,
  uni367: UNI_GRADES,
  india10: INDIA_GRADES,
};

function normaliseDigits(text: string): string {
  let out = "";
  for (const ch of Array.from(text)) {
    const code = ch.charCodeAt(0);
    if (code >= 0x0660 && code <= 0x0669) {
      out += String(code - 0x0660);
    } else if (code >= 0x06f0 && code <= 0x06f9) {
      out += String(code - 0x06f0);
    } else {
      out += ch;
    }
  }
  return out;
}

export function parseNumber(text: string): number {
  const cleaned = normaliseDigits(text).replace(/[,\u066b]/g, ".").replace(/\s+/g, "");
  if (cleaned === "") return Number.NaN;
  if (!/^\d*\.?\d*$/.test(cleaned)) return Number.NaN;
  if (!/\d/.test(cleaned)) return Number.NaN;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : Number.NaN;
}

export function roundTo(value: number, digits: number): number {
  const factor = Math.pow(10, digits);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function fixed(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "-";
  return roundTo(value, digits).toFixed(digits);
}

export function plainNumber(value: number): string {
  if (!Number.isFinite(value)) return "-";
  return String(roundTo(value, 4));
}

export function defaultCustom(): CustomGrade[] {
  return [
    { label: "A", points: "4" },
    { label: "B", points: "3" },
    { label: "C", points: "2" },
    { label: "D", points: "1" },
    { label: "F", points: "0" },
  ];
}

export function customToGrades(custom: CustomGrade[]): GradeDef[] {
  const out: GradeDef[] = [];
  for (const item of custom) {
    const label = item.label.trim();
    const points = parseNumber(item.points);
    if (label !== "" && Number.isFinite(points) && points <= 1000) {
      out.push({ label, points });
    }
  }
  return out;
}

export function gradesFor(scale: string, custom: CustomGrade[]): GradeDef[] {
  if (scale === "custom") return customToGrades(custom);
  return SCALES[scale] ?? US_GRADES;
}

export function highestPoints(grades: GradeDef[]): number {
  let top = 0;
  for (const item of grades) {
    if (item.points > top) top = item.points;
  }
  return top;
}

export function gradePoints(label: string, grades: GradeDef[]): number {
  const hit = grades.find((item) => item.label === label);
  return hit !== undefined ? hit.points : Number.NaN;
}

export function blankCourse(id: number): CourseRow {
  return { id, name: "", credits: "3", grade: "" };
}

export function blankSemester(id: number): SemesterRow {
  return { id, name: "", gpa: "", credits: "" };
}

export function semesterResult(rows: CourseRow[], grades: GradeDef[]): SemesterResult {
  let credits = 0;
  let points = 0;
  let counted = 0;
  let ungraded = 0;
  const badCreditRows: number[] = [];
  const badGradeRows: number[] = [];
  for (const row of rows) {
    if (row.grade === "") {
      if (row.credits.trim() + row.name.trim() !== "") ungraded += 1;
      continue;
    }
    const pts = gradePoints(row.grade, grades);
    if (!Number.isFinite(pts)) {
      badGradeRows.push(row.id);
      continue;
    }
    const cr = parseNumber(row.credits);
    if (!Number.isFinite(cr) || cr > MAX_CREDITS) {
      badCreditRows.push(row.id);
      continue;
    }
    credits += cr;
    points += cr * pts;
    counted += 1;
  }
  return {
    gpa: credits > 0 ? points / credits : Number.NaN,
    credits,
    points,
    counted,
    ungraded,
    badCreditRows,
    badGradeRows,
  };
}

export function combineResults(prevGpa: number, prevCredits: number, points: number, credits: number): number {
  const total = prevCredits + credits;
  if (total <= 0) return Number.NaN;
  return (prevGpa * prevCredits + points) / total;
}

export function cumulativeResult(rows: SemesterRow[], max: number): CumulativeResult {
  let credits = 0;
  let points = 0;
  let counted = 0;
  const badRows: number[] = [];
  const aboveMax: number[] = [];
  for (const row of rows) {
    const gt = row.gpa.trim();
    const ct = row.credits.trim();
    if (gt === "" && ct === "") continue;
    const gpa = parseNumber(gt);
    const cr = parseNumber(ct);
    if (!Number.isFinite(gpa) || !Number.isFinite(cr) || cr > MAX_CREDITS || gpa > 100) {
      badRows.push(row.id);
      continue;
    }
    if (Number.isFinite(max) && max > 0 && gpa > max + 0.000001) aboveMax.push(row.id);
    credits += cr;
    points += gpa * cr;
    counted += 1;
  }
  return {
    cgpa: credits > 0 ? points / credits : Number.NaN,
    credits,
    points,
    counted,
    badRows,
    aboveMax,
  };
}

export function planResult(current: number, earned: number, next: number, goal: number, max: number): PlanResult {
  if (!(next > 0)) {
    return { needed: Number.NaN, best: Number.NaN, worst: Number.NaN, total: Number.NaN };
  }
  const total = earned + next;
  return {
    needed: (goal * total - current * earned) / next,
    best: (current * earned + max * next) / total,
    worst: (current * earned) / total,
    total,
  };
}

export function methodFactor(method: string, multiplierText: string): number {
  if (method === "x95") return 9.5;
  if (method === "custom") return parseNumber(multiplierText);
  return Number.NaN;
}

export function gpaToPercent(value: number, max: number, method: string, factor: number): number {
  return method === "linear" ? (value / max) * 100 : value * factor;
}

export function percentToGpa(value: number, max: number, method: string, factor: number): number {
  return method === "linear" ? (value / 100) * max : value / factor;
}

export function scaleToScale(value: number, from: number, to: number): number {
  return (value / from) * to;
}

export function defaultSettings(): GpaSettings {
  return {
    tab: "semester",
    scale: "us",
    custom: defaultCustom(),
    scaleMax: "4",
    mode: "toPercent",
    method: "linear",
    multiplier: "9.5",
    decimals: 2,
  };
}

export function defaultDraft(): GpaDraft {
  return {
    rows: [blankCourse(1), blankCourse(2), blankCourse(3), blankCourse(4)],
    prevGpa: "",
    prevCredits: "",
    semesters: [blankSemester(5), blankSemester(6), blankSemester(7)],
    convertValue: "",
    convertTarget: "10",
    planCurrent: "",
    planEarned: "",
    planNext: "",
    planGoal: "",
  };
}

export function highestId(draft: GpaDraft): number {
  let top = 0;
  for (const row of draft.rows) {
    if (row.id > top) top = row.id;
  }
  for (const row of draft.semesters) {
    if (row.id > top) top = row.id;
  }
  return top;
}

function asString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

export function loadSettings(): GpaSettings {
  const base = defaultSettings();
  try {
    const text = window.localStorage.getItem(SETTINGS_KEY);
    if (text === null) return base;
    const parsed: unknown = JSON.parse(text);
    if (parsed === null) return base;
    if (typeof parsed !== "object") return base;
    const raw = parsed as { [key: string]: unknown };
    const tab = asString(raw["tab"], base.tab);
    if (TAB_IDS.includes(tab)) base.tab = tab;
    const scale = asString(raw["scale"], base.scale);
    if (SCALE_IDS.includes(scale)) base.scale = scale;
    const mode = asString(raw["mode"], base.mode);
    if (MODE_IDS.includes(mode)) base.mode = mode;
    const method = asString(raw["method"], base.method);
    if (METHOD_IDS.includes(method)) base.method = method;
    base.scaleMax = asString(raw["scaleMax"], base.scaleMax).slice(0, 8);
    base.multiplier = asString(raw["multiplier"], base.multiplier).slice(0, 8);
    const decimals = raw["decimals"];
    if (typeof decimals === "number" && DECIMAL_CHOICES.includes(decimals)) base.decimals = decimals;
    const customRaw = raw["custom"];
    if (Array.isArray(customRaw)) {
      const list: CustomGrade[] = [];
      for (const item of customRaw as unknown[]) {
        if (list.length >= MAX_GRADES) break;
        if (item === null) continue;
        if (typeof item !== "object") continue;
        const entry = item as { [key: string]: unknown };
        list.push({
          label: asString(entry["label"], "").slice(0, 8),
          points: asString(entry["points"], "").slice(0, 8),
        });
      }
      if (list.length > 0) base.custom = list;
    }
    return base;
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: GpaSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}

export function loadDraft(): GpaDraft {
  try {
    const text = window.localStorage.getItem(DRAFT_KEY);
    if (text === null) return defaultDraft();
    const parsed: unknown = JSON.parse(text);
    if (parsed === null) return defaultDraft();
    if (typeof parsed !== "object") return defaultDraft();
    const raw = parsed as { [key: string]: unknown };
    const base = defaultDraft();
    let nextId = 1;
    const rows: CourseRow[] = [];
    const rawRows = raw["rows"];
    if (Array.isArray(rawRows)) {
      for (const item of rawRows as unknown[]) {
        if (rows.length >= MAX_COURSES) break;
        if (item === null) continue;
        if (typeof item !== "object") continue;
        const entry = item as { [key: string]: unknown };
        rows.push({
          id: nextId,
          name: asString(entry["name"], "").slice(0, 40),
          credits: asString(entry["credits"], "").slice(0, 8),
          grade: asString(entry["grade"], "").slice(0, 8),
        });
        nextId += 1;
      }
    } else {
      for (let i = 0; i < 4; i += 1) {
        rows.push(blankCourse(nextId));
        nextId += 1;
      }
    }
    const semesters: SemesterRow[] = [];
    const rawSems = raw["semesters"];
    if (Array.isArray(rawSems)) {
      for (const item of rawSems as unknown[]) {
        if (semesters.length >= MAX_SEMESTERS) break;
        if (item === null) continue;
        if (typeof item !== "object") continue;
        const entry = item as { [key: string]: unknown };
        semesters.push({
          id: nextId,
          name: asString(entry["name"], "").slice(0, 40),
          gpa: asString(entry["gpa"], "").slice(0, 12),
          credits: asString(entry["credits"], "").slice(0, 8),
        });
        nextId += 1;
      }
    } else {
      for (let i = 0; i < 3; i += 1) {
        semesters.push(blankSemester(nextId));
        nextId += 1;
      }
    }
    return {
      rows,
      prevGpa: asString(raw["prevGpa"], base.prevGpa).slice(0, 12),
      prevCredits: asString(raw["prevCredits"], base.prevCredits).slice(0, 12),
      semesters,
      convertValue: asString(raw["convertValue"], base.convertValue).slice(0, 12),
      convertTarget: asString(raw["convertTarget"], base.convertTarget).slice(0, 12),
      planCurrent: asString(raw["planCurrent"], base.planCurrent).slice(0, 12),
      planEarned: asString(raw["planEarned"], base.planEarned).slice(0, 12),
      planNext: asString(raw["planNext"], base.planNext).slice(0, 12),
      planGoal: asString(raw["planGoal"], base.planGoal).slice(0, 12),
    };
  } catch {
    return defaultDraft();
  }
}

export function saveDraft(draft: GpaDraft): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    return;
  }
}
