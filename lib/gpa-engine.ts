export const SETTINGS_KEY = "tgp-gpa-settings";
export const TAB_IDS: string[] = ["gpa", "cgpa", "target"];
export const SCALE_IDS: string[] = ["4", "5", "10"];
export const MAX_ROWS = 60;
export const MAX_SEMS = 20;

export interface GradeRow {
  id: number;
  name: string;
  credit: string;
  grade: string;
}

export interface SemRow {
  id: number;
  name: string;
  gpa: string;
  credit: string;
}

export interface GradePoint {
  grade: string;
  point: number;
}

export interface ScaleInfo {
  id: string;
  label: string;
  max: number;
  note: string;
  grades: GradePoint[];
}

export interface GpaSettings {
  tab: string;
  scale: string;
}

export const SCALES: ScaleInfo[] = [
  {
    id: "4",
    label: "4.0 Scale",
    max: 4,
    note: "Used in the USA, Pakistan, Bangladesh, UAE and many other countries.",
    grades: [
      { grade: "A+", point: 4.0 },
      { grade: "A", point: 4.0 },
      { grade: "A-", point: 3.7 },
      { grade: "B+", point: 3.3 },
      { grade: "B", point: 3.0 },
      { grade: "B-", point: 2.7 },
      { grade: "C+", point: 2.3 },
      { grade: "C", point: 2.0 },
      { grade: "C-", point: 1.7 },
      { grade: "D+", point: 1.3 },
      { grade: "D", point: 1.0 },
      { grade: "F", point: 0.0 },
    ],
  },
  {
    id: "5",
    label: "5.0 Scale",
    max: 5,
    note: "Used in Nigeria, some Caribbean countries and a few universities.",
    grades: [
      { grade: "A", point: 5.0 },
      { grade: "B", point: 4.0 },
      { grade: "C", point: 3.0 },
      { grade: "D", point: 2.0 },
      { grade: "E", point: 1.0 },
      { grade: "F", point: 0.0 },
    ],
  },
  {
    id: "10",
    label: "10.0 Scale",
    max: 10,
    note: "Used in India, Nepal and some other countries (SGPA / CGPA).",
    grades: [
      { grade: "O", point: 10.0 },
      { grade: "A+", point: 9.0 },
      { grade: "A", point: 8.5 },
      { grade: "B+", point: 8.0 },
      { grade: "B", point: 7.0 },
      { grade: "C", point: 6.0 },
      { grade: "P", point: 5.0 },
      { grade: "F", point: 0.0 },
      { grade: "AB", point: 0.0 },
    ],
  },
];

let nextId = 1;

export function newId(): number {
  nextId += 1;
  return nextId;
}

export function resetIdCounter(start: number): void {
  nextId = start;
}

export function getScale(scaleId: string): ScaleInfo {
  for (let i = 0; i < SCALES.length; i += 1) {
    if (SCALES[i].id === scaleId) return SCALES[i];
  }
  return SCALES[0];
}

export function defaultGrade(scaleId: string): string {
  const sc = getScale(scaleId);
  return sc.grades[0].grade;
}

export function pointOf(scaleId: string, grade: string): number {
  const sc = getScale(scaleId);
  for (let i = 0; i < sc.grades.length; i += 1) {
    if (sc.grades[i].grade === grade) return sc.grades[i].point;
  }
  return 0;
}

export function makeRow(scaleId: string): GradeRow {
  return { id: newId(), name: "", credit: "3", grade: defaultGrade(scaleId) };
}

export function makeRows(scaleId: string, count: number): GradeRow[] {
  const rows: GradeRow[] = [];
  for (let i = 0; i < count; i += 1) {
    rows.push(makeRow(scaleId));
  }
  return rows;
}

export function makeSem(): SemRow {
  return { id: newId(), name: "", gpa: "", credit: "" };
}

export function makeSems(count: number): SemRow[] {
  const rows: SemRow[] = [];
  for (let i = 0; i < count; i += 1) {
    const row = makeSem();
    row.name = `Semester ${i + 1}`;
    rows.push(row);
  }
  return rows;
}

export function cleanCredit(text: string): string {
  let out = "";
  let dot = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch >= "0" && ch <= "9") {
      out += ch;
    } else if (ch === "." && dot === false) {
      dot = true;
      out += ch;
    }
  }
  if (out.startsWith(".")) out = `0${out}`;
  if (out.length > 6) out = out.slice(0, 6);
  return out;
}

export function creditNum(text: string): number {
  const v = Number(text);
  if (Number.isFinite(v) === false) return 0;
  if (v < 0) return 0;
  if (v > 99) return 99;
  return v;
}

export function gpaNum(text: string): number {
  const v = Number(text);
  if (Number.isFinite(v) === false) return Number.NaN;
  if (v < 0) return Number.NaN;
  if (v > 10.01) return Number.NaN;
  return v;
}

export interface GpaResult {
  filled: number;
  totalCredits: number;
  totalPoints: number;
  gpa: number;
  percent: number;
  letter: string;
}

const EMPTY_GPA: GpaResult = {
  filled: 0,
  totalCredits: 0,
  totalPoints: 0,
  gpa: 0,
  percent: 0,
  letter: "-",
};

export function calcGpa(rows: GradeRow[], scaleId: string): GpaResult {
  const sc = getScale(scaleId);
  let totalCredits = 0;
  let totalPoints = 0;
  let filled = 0;

  for (let i = 0; i < rows.length; i += 1) {
    const cr = creditNum(rows[i].credit);
    if (cr <= 0) continue;
    filled += 1;
    const pt = pointOf(scaleId, rows[i].grade);
    totalCredits += cr;
    totalPoints += cr * pt;
  }

  if (totalCredits <= 0) return EMPTY_GPA;

  const gpa = totalPoints / totalCredits;
  const percent = (gpa / sc.max) * 100;
  return { filled, totalCredits, totalPoints: round4(totalPoints), gpa, percent, letter: letterOf(gpa, sc) };
}

export interface CgpaResult {
  filled: number;
  totalCredits: number;
  totalPoints: number;
  cgpa: number;
  percent: number;
  letter: string;
}

const EMPTY_CGPA: CgpaResult = {
  filled: 0,
  totalCredits: 0,
  totalPoints: 0,
  cgpa: 0,
  percent: 0,
  letter: "-",
};

export function calcCgpa(rows: SemRow[], scaleId: string): CgpaResult {
  const sc = getScale(scaleId);
  let totalCredits = 0;
  let totalPoints = 0;
  let filled = 0;

  for (let i = 0; i < rows.length; i += 1) {
    const gpa = gpaNum(rows[i].gpa);
    const cr = creditNum(rows[i].credit);
    if (Number.isNaN(gpa)) continue;
    if (cr <= 0) continue;
    filled += 1;
    totalCredits += cr;
    totalPoints += gpa * cr;
  }

  if (totalCredits <= 0) return EMPTY_CGPA;

  const cgpa = totalPoints / totalCredits;
  const percent = (cgpa / sc.max) * 100;
  return { filled, totalCredits, totalPoints: round4(totalPoints), cgpa, percent, letter: letterOf(cgpa, sc) };
}

export interface TargetResult {
  ok: boolean;
  needed: number;
  impossible: boolean;
  already: boolean;
  done: boolean;
  message: string;
}

export function calcTarget(
  currentGpaText: string,
  currentCrText: string,
  targetGpaText: string,
  remainCrText: string,
  scaleId: string,
): TargetResult {
  const sc = getScale(scaleId);
  const cg = gpaNum(currentGpaText);
  const cc = creditNum(currentCrText);
  const tg = gpaNum(targetGpaText);
  const rc = creditNum(remainCrText);

  if (Number.isNaN(cg) || cc <= 0) {
    return { ok: false, needed: 0, impossible: false, already: false, done: false, message: "current" };
  }
  if (Number.isNaN(tg) || tg <= 0) {
    return { ok: false, needed: 0, impossible: false, already: false, done: false, message: "target" };
  }
  if (tg > sc.max + 0.001) {
    return { ok: false, needed: 0, impossible: false, already: false, done: false, message: "over" };
  }
  if (rc <= 0) {
    return { ok: false, needed: 0, impossible: false, already: false, done: false, message: "remain" };
  }

  const needed = (tg * (cc + rc) - cg * cc) / rc;

  if (needed <= 0.0001) {
    return { ok: true, needed: 0, impossible: false, already: true, done: false, message: "" };
  }
  if (needed > sc.max + 0.0001) {
    return { ok: true, needed, impossible: true, already: false, done: false, message: "" };
  }
  return { ok: true, needed, impossible: false, already: false, done: true, message: "" };
}

export function letterOf(gpa: number, sc: ScaleInfo): string {
  let best = sc.grades[sc.grades.length - 1].grade;
  for (let i = 0; i < sc.grades.length; i += 1) {
    if (gpa + 0.0001 >= sc.grades[i].point) {
      best = sc.grades[i].grade;
      break;
    }
  }
  return best;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export function fix(n: number, digits: number): string {
  return n.toFixed(digits).replace(/\.?0+$/, "");
}

export function defaultSettings(): GpaSettings {
  return { tab: "gpa", scale: "4" };
}

function asRecord(value: unknown): { [key: string]: unknown } {
  if (typeof value === "object" && value !== null) {
    return value as { [key: string]: unknown };
  }
  return {};
}

function pick(value: unknown, list: string[], fallback: string): string {
  return typeof value === "string" && list.includes(value) ? value : fallback;
}

export function loadSettings(): GpaSettings {
  const base = defaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return base;
    const data = asRecord(JSON.parse(raw));
    return {
      tab: pick(data.tab, TAB_IDS, base.tab),
      scale: pick(data.scale, SCALE_IDS, base.scale),
    };
  } catch {
    return base;
  }
}

export function saveSettings(settings: GpaSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
