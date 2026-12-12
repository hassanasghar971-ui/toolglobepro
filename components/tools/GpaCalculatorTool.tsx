"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  DECIMAL_CHOICES,
  EXAMPLE_CREDITS,
  EXAMPLE_GRADES,
  EXAMPLE_SEM_CREDITS,
  EXAMPLE_SEM_GPAS,
  MAX_COURSES,
  MAX_GRADES,
  MAX_SEMESTERS,
  METHOD_IDS,
  MODE_IDS,
  SCALE_IDS,
  TAB_IDS,
  blankCourse,
  blankSemester,
  combineResults,
  cumulativeResult,
  defaultDraft,
  defaultSettings,
  fixed,
  gpaToPercent,
  gradePoints,
  gradesFor,
  highestId,
  highestPoints,
  loadDraft,
  loadSettings,
  methodFactor,
  parseNumber,
  percentToGpa,
  plainNumber,
  planResult,
  roundTo,
  saveDraft,
  saveSettings,
  scaleToScale,
  semesterResult,
} from "../../lib/gpa-engine";
import type { CourseRow, CustomGrade, GpaDraft, GpaSettings, SemesterRow } from "../../lib/gpa-engine";
import { GPA_TEXT as T } from "../../lib/gpa-text";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const MAX_SHORTCUTS: string[] = ["4", "4.3", "5", "10"];
const DIV = "\u00f7";
const TIMES = "\u00d7";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall back to the old way below */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function saveText(filename: string, text: string): void {
  const blob = new Blob(["\ufeff", text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function Btn(props: { label: string; kind?: string; disabled?: boolean; onClick: () => void }) {
  const kind = props.kind ?? "secondary";
  const cls = kind === "primary" ? "btn-primary" : kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button
      type="button"
      className={`${cls} ${BTN}`}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Chip(props: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11 shrink-0 whitespace-nowrap"
      aria-pressed={props.on}
      style={props.on ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Card(props: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="card flex flex-col gap-3 p-4">
      <h2 className="text-base font-semibold">{props.title}</h2>
      {props.hint !== undefined ? <p className="text-sm opacity-80">{props.hint}</p> : null}
      {props.children}
    </section>
  );
}

function Stat(props: { label: string; value: string; wide?: boolean }) {
  const wide = props.wide === true;
  return (
    <div className={wide ? "col-span-2 rounded-lg border p-3" : "rounded-lg border p-3"} style={borderStyle}>
      <div className="text-xs opacity-75">{props.label}</div>
      <div className={wide ? "text-3xl font-bold" : "text-lg font-semibold"} dir="ltr">
        {props.value}
      </div>
    </div>
  );
}

function Amber(props: { text: string }) {
  return (
    <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
      {props.text}
    </div>
  );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="flex min-w-[7rem] flex-1 flex-col gap-1 text-sm">
      <span className="font-medium">{props.label}</span>
      <input
        className="input min-h-11 w-full"
        dir="ltr"
        inputMode="decimal"
        autoComplete="off"
        maxLength={12}
        value={props.value}
        placeholder={props.placeholder ?? ""}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

export default function GpaCalculatorTool() {
  const [settings, setSettings] = useState(() => defaultSettings());
  const [draft, setDraft] = useState(() => defaultDraft());
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const idRef = useRef(100);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  useEffect(() => {
    const s = loadSettings();
    const d = loadDraft();
    setSettings(s);
    setDraft(d);
    idRef.current = highestId(d) + 1;
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    saveSettings(settings);
    return undefined;
  }, [loaded, settings]);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => saveDraft(draft), 300);
    return () => window.clearTimeout(id);
  }, [loaded, draft]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const flash = (message: string, bad?: boolean) => {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4200);
  };

  const patch = (p: Partial<GpaSettings>) => setSettings((prev) => ({ ...prev, ...p }));
  const patchDraft = (p: Partial<GpaDraft>) => setDraft((prev) => ({ ...prev, ...p }));
  const takeId = () => {
    const id = idRef.current;
    idRef.current += 1;
    return id;
  };

  const digits = settings.decimals;
  const grades = useMemo(() => gradesFor(settings.scale, settings.custom), [settings.scale, settings.custom]);
  const maxValue = parseNumber(settings.scaleMax);
  const semester = useMemo(() => semesterResult(draft.rows, grades), [draft.rows, grades]);
  const cumulative = useMemo(() => cumulativeResult(draft.semesters, maxValue), [draft.semesters, maxValue]);
  const pointsList = grades.map((gd) => `${gd.label} ${gd.points}`).join(", ");

  const prevGpaN = parseNumber(draft.prevGpa);
  const prevCreditsN = parseNumber(draft.prevCredits);
  const prevTyped = draft.prevGpa.trim() + draft.prevCredits.trim() !== "";
  const prevOk = Number.isFinite(prevGpaN) && Number.isFinite(prevCreditsN) && prevGpaN <= 100 && prevCreditsN <= 1000;
  const newCgpa =
    prevOk && semester.credits > 0
      ? combineResults(prevGpaN, prevCreditsN, semester.points, semester.credits)
      : Number.NaN;
  const newCredits = prevCreditsN + semester.credits;

  const convertInfo = useMemo(() => {
    const value = parseNumber(draft.convertValue);
    const from = parseNumber(settings.scaleMax);
    const to = parseNumber(draft.convertTarget);
    const factor = methodFactor(settings.method, settings.multiplier);
    const mode = settings.mode;
    const method = settings.method;
    const needFrom = mode === "scale" ? true : method === "linear";
    const needFactor = mode === "scale" ? false : method !== "linear";
    const needTo = mode === "scale";
    let problem = "";
    if (!Number.isFinite(value)) problem = "value";
    else if (needFrom && !(from > 0)) problem = "max";
    else if (needTo && !(to > 0)) problem = "target";
    else if (needFactor && !(factor > 0)) problem = "factor";
    let result = Number.NaN;
    let warning = "";
    let work = "";
    let line = "";
    if (problem === "") {
      if (mode === "toPercent") {
        result = gpaToPercent(value, from, method, factor);
        work =
          method === "linear"
            ? `${plainNumber(value)} ${DIV} ${plainNumber(from)} ${TIMES} 100 = ${plainNumber(result)}`
            : `${plainNumber(value)} ${TIMES} ${plainNumber(factor)} = ${plainNumber(result)}`;
        if (needFrom && value > from) warning = "aboveScale";
        line = `${fixed(result, digits)}%`;
      } else if (mode === "fromPercent") {
        result = percentToGpa(value, from, method, factor);
        work =
          method === "linear"
            ? `${plainNumber(value)} ${DIV} 100 ${TIMES} ${plainNumber(from)} = ${plainNumber(result)}`
            : `${plainNumber(value)} ${DIV} ${plainNumber(factor)} = ${plainNumber(result)}`;
        if (value > 100) warning = "aboveHundred";
        line = fixed(result, digits);
      } else {
        result = scaleToScale(value, from, to);
        work = `${plainNumber(value)} ${DIV} ${plainNumber(from)} ${TIMES} ${plainNumber(to)} = ${plainNumber(result)}`;
        if (value > from) warning = "aboveScale";
        line = fixed(result, digits);
      }
    }
    return { problem, warning, result, work, line };
  }, [
    draft.convertValue,
    draft.convertTarget,
    settings.scaleMax,
    settings.method,
    settings.multiplier,
    settings.mode,
    digits,
  ]);

  const planInfo = useMemo(() => {
    const current = parseNumber(draft.planCurrent);
    const earned = parseNumber(draft.planEarned);
    const next = parseNumber(draft.planNext);
    const goal = parseNumber(draft.planGoal);
    const max = parseNumber(settings.scaleMax);
    let problem = "";
    if (!Number.isFinite(current)) problem = "current";
    else if (!Number.isFinite(earned)) problem = "earned";
    else if (!(next > 0)) problem = "next";
    else if (!Number.isFinite(goal)) problem = "goal";
    else if (!(max > 0)) problem = "max";
    const plan = planResult(current, earned, next, goal, max);
    let status = "";
    let line = "";
    if (problem === "") {
      if (plan.needed > max + 0.000001) {
        status = "unreachable";
        line = T.planUnreachable(fixed(plan.needed, digits), plainNumber(max));
      } else if (plan.needed <= 0) {
        status = "already";
        line = T.planAlready;
      } else {
        status = "ok";
        line = `${T.neededLabel}: ${fixed(plan.needed, digits)}`;
      }
    }
    return { problem, status, line, plan };
  }, [
    draft.planCurrent,
    draft.planEarned,
    draft.planNext,
    draft.planGoal,
    settings.scaleMax,
    digits,
  ]);

  const needsMax = settings.mode === "scale" ? true : settings.method === "linear";
  const usesMultiplier = settings.mode !== "scale" && settings.method === "custom";
  const resultLabel =
    settings.mode === "toPercent" ? T.percentageIs : settings.mode === "fromPercent" ? T.gpaIs : T.scaleIs;

  const tab = settings.tab;
  const hasResult =
    tab === "semester"
      ? Number.isFinite(semester.gpa)
      : tab === "cumulative"
        ? Number.isFinite(cumulative.cgpa)
        : tab === "convert"
          ? convertInfo.problem === ""
          : planInfo.status !== "";

  let headline = "";
  if (tab === "semester" && Number.isFinite(semester.gpa)) {
    headline = `${T.gpaLabel}: ${fixed(semester.gpa, digits)}`;
  } else if (tab === "cumulative" && Number.isFinite(cumulative.cgpa)) {
    headline = `${T.cgpaLabel}: ${fixed(cumulative.cgpa, digits)}`;
  } else if (tab === "convert" && convertInfo.problem === "") {
    headline = `${resultLabel}: ${convertInfo.line}`;
  } else if (tab === "target") {
    headline = planInfo.line;
  }

  const chooseScale = (id: string) => {
    const top = highestPoints(gradesFor(id, settings.custom));
    setSettings((prev) => ({
      ...prev,
      scale: id,
      scaleMax: top > 0 ? String(roundTo(top, 2)) : prev.scaleMax,
    }));
  };

  const updateCustom = (index: number, p: Partial<CustomGrade>) =>
    setSettings((prev) => ({
      ...prev,
      custom: prev.custom.map((c, i) => (i === index ? { ...c, ...p } : c)),
    }));

  const addCustom = () => {
    if (settings.custom.length >= MAX_GRADES) {
      flash(T.maxGrades(MAX_GRADES), true);
      return;
    }
    setSettings((prev) => ({ ...prev, custom: [...prev.custom, { label: "", points: "" }] }));
  };

  const removeCustom = (index: number) => {
    if (settings.custom.length <= 1) return;
    setSettings((prev) => ({ ...prev, custom: prev.custom.filter((c, i) => i !== index) }));
  };

  const updateCourse = (id: number, p: Partial<CourseRow>) =>
    setDraft((prev) => ({ ...prev, rows: prev.rows.map((r) => (r.id === id ? { ...r, ...p } : r)) }));

  const addCourse = () => {
    if (draft.rows.length >= MAX_COURSES) {
      flash(T.maxCourses(MAX_COURSES), true);
      return;
    }
    const id = takeId();
    setDraft((prev) => ({ ...prev, rows: [...prev.rows, blankCourse(id)] }));
  };

  const removeCourse = (id: number) =>
    setDraft((prev) => ({ ...prev, rows: prev.rows.filter((r) => r.id !== id) }));

  const updateSemester = (id: number, p: Partial<SemesterRow>) =>
    setDraft((prev) => ({
      ...prev,
      semesters: prev.semesters.map((r) => (r.id === id ? { ...r, ...p } : r)),
    }));

  const addSemester = () => {
    if (draft.semesters.length >= MAX_SEMESTERS) {
      flash(T.maxSemesters(MAX_SEMESTERS), true);
      return;
    }
    const id = takeId();
    setDraft((prev) => ({ ...prev, semesters: [...prev.semesters, blankSemester(id)] }));
  };

  const removeSemester = (id: number) =>
    setDraft((prev) => ({ ...prev, semesters: prev.semesters.filter((r) => r.id !== id) }));

  const pushSemester = () => {
    if (!Number.isFinite(semester.gpa)) {
      flash(T.nothingToAdd, true);
      return;
    }
    const filled = draft.semesters.filter((r) => (r.gpa + r.credits).trim() !== "").length;
    if (filled >= MAX_SEMESTERS) {
      flash(T.maxSemesters(MAX_SEMESTERS), true);
      return;
    }
    const row: SemesterRow = {
      id: takeId(),
      name: T.semesterN(filled + 1),
      gpa: String(roundTo(semester.gpa, 4)),
      credits: String(roundTo(semester.credits, 2)),
    };
    setDraft((prev) => {
      const blank = prev.semesters.findIndex((r) => (r.gpa + r.credits).trim() === "");
      if (blank >= 0) {
        const copy = prev.semesters.slice();
        copy[blank] = row;
        return { ...prev, semesters: copy };
      }
      return { ...prev, semesters: [...prev.semesters, row] };
    });
    flash(T.addedToList);
  };

  const freshCourses = () => {
    const rows: CourseRow[] = [];
    for (let i = 0; i < 4; i += 1) rows.push(blankCourse(takeId()));
    return rows;
  };

  const freshSemesters = () => {
    const rows: SemesterRow[] = [];
    for (let i = 0; i < 3; i += 1) rows.push(blankSemester(takeId()));
    return rows;
  };

  const loadExample = () => {
    if (tab === "semester") {
      const rows: CourseRow[] = [];
      for (let i = 0; i < EXAMPLE_GRADES.length; i += 1) {
        rows.push({
          id: takeId(),
          name: T.exampleCourses[i] ?? "",
          credits: EXAMPLE_CREDITS[i] ?? "3",
          grade: EXAMPLE_GRADES[i] ?? "",
        });
      }
      patch({ scale: "us", scaleMax: "4" });
      patchDraft({ rows, prevGpa: "3.2", prevCredits: "30" });
    } else if (tab === "cumulative") {
      const rows: SemesterRow[] = [];
      for (let i = 0; i < EXAMPLE_SEM_GPAS.length; i += 1) {
        rows.push({
          id: takeId(),
          name: T.semesterN(i + 1),
          gpa: EXAMPLE_SEM_GPAS[i] ?? "",
          credits: EXAMPLE_SEM_CREDITS[i] ?? "",
        });
      }
      patch({ scaleMax: "4" });
      patchDraft({ semesters: rows });
    } else if (tab === "convert") {
      patch({ mode: "toPercent", method: "linear", scaleMax: "10" });
      patchDraft({ convertValue: "8.5", convertTarget: "4" });
    } else {
      patch({ scaleMax: "4" });
      patchDraft({ planCurrent: "3.2", planEarned: "60", planNext: "15", planGoal: "3.3" });
    }
    flash(T.exampleLoaded);
  };

  const clearTab = () => {
    if (tab === "semester") {
      patchDraft({ rows: freshCourses(), prevGpa: "", prevCredits: "" });
    } else if (tab === "cumulative") {
      patchDraft({ semesters: freshSemesters() });
    } else if (tab === "convert") {
      patchDraft({ convertValue: "" });
    } else {
      patchDraft({ planCurrent: "", planEarned: "", planNext: "", planGoal: "" });
    }
    flash(T.cleared);
  };

  const resetAll = () => {
    if (!armed) {
      setArmed(true);
      flash(T.resetArm);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    const s = defaultSettings();
    const d = defaultDraft();
    setSettings(s);
    setDraft(d);
    idRef.current = highestId(d) + 1;
    flash(T.resetDone);
  };

  const reportText = (): string => {
    const lines: string[] = [];
    lines.push(T.reportHeadings[tab] ?? T.reportFallback);
    if (tab === "semester") {
      lines.push(`${T.scaleLabel}: ${T.scaleNames[settings.scale] ?? settings.scale}`);
      lines.push("");
      draft.rows.forEach((row, index) => {
        if (row.grade === "") return;
        const pts = gradePoints(row.grade, grades);
        const cr = parseNumber(row.credits);
        if (!Number.isFinite(pts)) return;
        if (!Number.isFinite(cr)) return;
        const name = row.name.trim() === "" ? T.courseN(index + 1) : row.name.trim();
        lines.push(T.reportCourse(name, plainNumber(cr), row.grade, plainNumber(pts)));
      });
      lines.push("");
      lines.push(`${T.gpaLabel}: ${fixed(semester.gpa, digits)}`);
      lines.push(`${T.creditsLabel}: ${plainNumber(semester.credits)}`);
      lines.push(`${T.pointsLabel}: ${fixed(semester.points, 2)}`);
      if (Number.isFinite(newCgpa)) {
        lines.push(`${T.prevGpa}: ${plainNumber(prevGpaN)}`);
        lines.push(`${T.prevCredits}: ${plainNumber(prevCreditsN)}`);
        lines.push(`${T.newCgpa}: ${fixed(newCgpa, digits)}`);
      }
    } else if (tab === "cumulative") {
      draft.semesters.forEach((row, index) => {
        const gpa = parseNumber(row.gpa);
        const cr = parseNumber(row.credits);
        if (!Number.isFinite(gpa)) return;
        if (!Number.isFinite(cr)) return;
        const name = row.name.trim() === "" ? T.semesterN(index + 1) : row.name.trim();
        lines.push(T.reportSemester(name, plainNumber(gpa), plainNumber(cr)));
      });
      lines.push("");
      lines.push(`${T.cgpaLabel}: ${fixed(cumulative.cgpa, digits)}`);
      lines.push(`${T.totalCredits}: ${plainNumber(cumulative.credits)}`);
      lines.push(`${T.totalPoints}: ${fixed(cumulative.points, 2)}`);
    } else if (tab === "convert") {
      lines.push(T.modes[settings.mode] ?? settings.mode);
      if (settings.mode !== "scale") lines.push(T.methods[settings.method] ?? settings.method);
      lines.push(`${resultLabel}: ${convertInfo.line}`);
      lines.push(convertInfo.work);
    } else {
      lines.push(`${T.currentCgpa}: ${draft.planCurrent.trim()}`);
      lines.push(`${T.earnedCredits}: ${draft.planEarned.trim()}`);
      lines.push(`${T.nextCredits}: ${draft.planNext.trim()}`);
      lines.push(`${T.goalCgpa}: ${draft.planGoal.trim()}`);
      lines.push("");
      lines.push(planInfo.line);
      lines.push(`${T.bestLabel}: ${fixed(planInfo.plan.best, digits)}`);
      lines.push(`${T.worstLabel}: ${fixed(planInfo.plan.worst, digits)}`);
    }
    lines.push("");
    lines.push(T.reportFooter);
    return lines.join("\n");
  };

  const doCopy = async () => {
    if (!hasResult) {
      flash(T.nothingToCopy, true);
      return;
    }
    const ok = await copyText(reportText());
    flash(ok ? T.copied : T.copyFailed, !ok);
  };

  const doDownload = () => {
    if (!hasResult) {
      flash(T.nothingToCopy, true);
      return;
    }
    saveText(`gpa-${tab}.txt`, reportText());
    flash(T.saved);
  };

  const doShare = async () => {
    if (!hasResult) {
      flash(T.nothingToCopy, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text: reportText() });
      flash(T.shared);
    } catch {
      return;
    }
  };

  const decimalsRow = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm">{T.decimalsLabel}</span>
      {DECIMAL_CHOICES.map((d) => (
        <Chip key={d} label={String(d)} on={digits === d} onClick={() => patch({ decimals: d })} />
      ))}
    </div>
  );

  const maxShortcuts = (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {MAX_SHORTCUTS.map((v) => (
        <Chip key={v} label={v} on={settings.scaleMax === v} onClick={() => patch({ scaleMax: v })} />
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.tabsLabel}>
        {TAB_IDS.map((id) => (
          <Chip key={id} label={T.tabs[id] ?? id} on={tab === id} onClick={() => patch({ tab: id })} />
        ))}
      </div>
      <p className="text-sm opacity-80">{T.tabHints[tab] ?? ""}</p>

      {tab === "semester" ? (
        <div className="flex flex-col gap-4">
          <Card title={T.scaleHeading} hint={T.scaleHint}>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {SCALE_IDS.map((id) => (
                <Chip
                  key={id}
                  label={T.scaleNames[id] ?? id}
                  on={settings.scale === id}
                  onClick={() => chooseScale(id)}
                />
              ))}
            </div>
            {settings.scale === "custom" ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm opacity-80">{T.customHint}</p>
                {settings.custom.map((c, i) => (
                  <div key={i} className="flex items-end gap-2">
                    <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                      <span>{T.gradeLabel}</span>
                      <input
                        className="input min-h-11 w-full"
                        dir="ltr"
                        maxLength={8}
                        value={c.label}
                        onChange={(e) => updateCustom(i, { label: e.target.value })}
                      />
                    </label>
                    <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                      <span>{T.pointsShort}</span>
                      <input
                        className="input min-h-11 w-full"
                        dir="ltr"
                        inputMode="decimal"
                        maxLength={8}
                        value={c.points}
                        onChange={(e) => updateCustom(i, { points: e.target.value })}
                      />
                    </label>
                    <Btn label={T.removeGrade} kind="ghost" onClick={() => removeCustom(i)} />
                  </div>
                ))}
                <div>
                  <Btn label={T.addGrade} onClick={addCustom} />
                </div>
              </div>
            ) : (
              <p className="text-xs opacity-75" dir="ltr">
                {T.pointsUsed} {pointsList}
              </p>
            )}
          </Card>

          <Card title={T.resultHeading}>
            {Number.isFinite(semester.gpa) ? (
              <div className="grid grid-cols-2 gap-2">
                <Stat wide label={T.gpaLabel} value={fixed(semester.gpa, digits)} />
                <Stat label={T.creditsLabel} value={plainNumber(semester.credits)} />
                <Stat label={T.pointsLabel} value={fixed(semester.points, 2)} />
                <Stat label={T.coursesLabel} value={String(semester.counted)} />
              </div>
            ) : (
              <p className="text-sm">{T.noGradesYet}</p>
            )}
            {Number.isFinite(newCgpa) ? (
              <div className="grid grid-cols-2 gap-2">
                <Stat wide label={T.newCgpa} value={fixed(newCgpa, digits)} />
                <Stat label={T.newTotalCredits} value={plainNumber(newCredits)} />
              </div>
            ) : null}
            {prevTyped && !prevOk ? <Amber text={T.prevProblem} /> : null}
            {semester.badCreditRows.length > 0 ? <Amber text={T.badCredits(semester.badCreditRows.length)} /> : null}
            {semester.badGradeRows.length > 0 ? <Amber text={T.badGrades(semester.badGradeRows.length)} /> : null}
            {semester.ungraded > 0 ? <p className="text-xs opacity-75">{T.ungradedNote(semester.ungraded)}</p> : null}
            {decimalsRow}
          </Card>

          <Card title={T.coursesHeading}>
            <div className="flex flex-col gap-3">
              {draft.rows.map((row, index) => {
                const badGrade = semester.badGradeRows.includes(row.id);
                const badCredit = semester.badCreditRows.includes(row.id);
                const flagged = badGrade ? true : badCredit;
                const known = row.grade === "" ? true : grades.some((gd) => gd.label === row.grade);
                return (
                  <div
                    key={row.id}
                    className="flex flex-col gap-2 rounded-lg border p-3"
                    style={flagged ? amberStyle : borderStyle}
                  >
                    <input
                      className="input min-h-11 w-full"
                      dir="auto"
                      maxLength={40}
                      placeholder={T.courseN(index + 1)}
                      aria-label={T.courseName}
                      value={row.name}
                      onChange={(e) => updateCourse(row.id, { name: e.target.value })}
                    />
                    <div className="flex items-end gap-2">
                      <label className="flex w-24 shrink-0 flex-col gap-1 text-xs">
                        <span>{T.credits}</span>
                        <input
                          className="input min-h-11 w-full"
                          dir="ltr"
                          inputMode="decimal"
                          maxLength={6}
                          value={row.credits}
                          onChange={(e) => updateCourse(row.id, { credits: e.target.value })}
                        />
                      </label>
                      <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
                        <span>{T.grade}</span>
                        <select
                          className="input min-h-11 w-full"
                          value={row.grade}
                          onChange={(e) => updateCourse(row.id, { grade: e.target.value })}
                        >
                          <option value="">{T.noGrade}</option>
                          {known ? null : <option value={row.grade}>{T.notInScale(row.grade)}</option>}
                          {grades.map((gd, gi) => (
                            <option key={gi} value={gd.label}>
                              {`${gd.label} (${gd.points})`}
                            </option>
                          ))}
                        </select>
                      </label>
                      <Btn label={T.removeCourse} kind="ghost" onClick={() => removeCourse(row.id)} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2">
              <Btn label={T.addCourse} kind="primary" onClick={addCourse} />
              <Btn label={T.loadExample} onClick={loadExample} />
              <Btn label={T.addToSemesters} onClick={pushSemester} />
              <Btn label={T.clearList} kind="ghost" onClick={clearTab} />
            </div>
          </Card>

          <Card title={T.prevHeading} hint={T.prevHint}>
            <div className="flex flex-wrap gap-3">
              <Field label={T.prevGpa} value={draft.prevGpa} onChange={(v) => patchDraft({ prevGpa: v })} />
              <Field label={T.prevCredits} value={draft.prevCredits} onChange={(v) => patchDraft({ prevCredits: v })} />
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "cumulative" ? (
        <div className="flex flex-col gap-4">
          <Card title={T.resultHeading}>
            {Number.isFinite(cumulative.cgpa) ? (
              <div className="grid grid-cols-2 gap-2">
                <Stat wide label={T.cgpaLabel} value={fixed(cumulative.cgpa, digits)} />
                <Stat label={T.totalCredits} value={plainNumber(cumulative.credits)} />
                <Stat label={T.totalPoints} value={fixed(cumulative.points, 2)} />
                <Stat label={T.semestersCounted} value={String(cumulative.counted)} />
              </div>
            ) : (
              <p className="text-sm">{T.noSemesters}</p>
            )}
            {cumulative.badRows.length > 0 ? <Amber text={T.badSemesters(cumulative.badRows.length)} /> : null}
            {cumulative.aboveMax.length > 0 ? (
              <Amber text={T.aboveMaxNote(cumulative.aboveMax.length, plainNumber(maxValue))} />
            ) : null}
            {decimalsRow}
          </Card>

          <Card title={T.semestersHeading} hint={T.semestersHint}>
            <div className="flex flex-col gap-3">
              {draft.semesters.map((row, index) => {
                const bad = cumulative.badRows.includes(row.id);
                const over = cumulative.aboveMax.includes(row.id);
                return (
                  <div
                    key={row.id}
                    className="flex flex-col gap-2 rounded-lg border p-3"
                    style={bad ? redStyle : over ? amberStyle : borderStyle}
                  >
                    <input
                      className="input min-h-11 w-full"
                      dir="auto"
                      maxLength={40}
                      placeholder={T.semesterN(index + 1)}
                      aria-label={T.semesterName}
                      value={row.name}
                      onChange={(e) => updateSemester(row.id, { name: e.target.value })}
                    />
                    <div className="flex items-end gap-2">
                      <Field label={T.semGpa} value={row.gpa} onChange={(v) => updateSemester(row.id, { gpa: v })} />
                      <Field label={T.credits} value={row.credits} onChange={(v) => updateSemester(row.id, { credits: v })} />
                      <Btn label={T.removeCourse} kind="ghost" onClick={() => removeSemester(row.id)} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2">
              <Btn label={T.addSemester} kind="primary" onClick={addSemester} />
              <Btn label={T.loadExample} onClick={loadExample} />
              <Btn label={T.clearList} kind="ghost" onClick={clearTab} />
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "convert" ? (
        <div className="flex flex-col gap-4">
          <Card title={T.convertHeading}>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {MODE_IDS.map((id) => (
                <Chip key={id} label={T.modes[id] ?? id} on={settings.mode === id} onClick={() => patch({ mode: id })} />
              ))}
            </div>
            {settings.mode !== "scale" ? (
              <div className="flex flex-col gap-2">
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {METHOD_IDS.map((id) => (
                    <Chip
                      key={id}
                      label={T.methods[id] ?? id}
                      on={settings.method === id}
                      onClick={() => patch({ method: id })}
                    />
                  ))}
                </div>
                <p className="text-xs opacity-75">{T.methodHints[settings.method] ?? ""}</p>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-3">
              <Field
                label={settings.mode === "fromPercent" ? T.valuePercent : T.valueGpa}
                value={draft.convertValue}
                onChange={(v) => patchDraft({ convertValue: v })}
              />
              {needsMax ? (
                <Field label={T.scaleMaxLabel} value={settings.scaleMax} onChange={(v) => patch({ scaleMax: v })} />
              ) : null}
              {settings.mode === "scale" ? (
                <Field
                  label={T.targetMaxLabel}
                  value={draft.convertTarget}
                  onChange={(v) => patchDraft({ convertTarget: v })}
                />
              ) : null}
              {usesMultiplier ? (
                <Field label={T.multiplierLabel} value={settings.multiplier} onChange={(v) => patch({ multiplier: v })} />
              ) : null}
            </div>
            {needsMax ? maxShortcuts : null}
            <div className="flex flex-wrap gap-2">
              <Btn label={T.loadExample} onClick={loadExample} />
              <Btn label={T.clearList} kind="ghost" onClick={clearTab} />
            </div>
          </Card>

          <Card title={T.resultHeading}>
            {convertInfo.problem !== "" ? (
              <p className="text-sm">{T.convertProblems[convertInfo.problem] ?? ""}</p>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <Stat wide label={resultLabel} value={convertInfo.line} />
                </div>
                <p className="text-sm" dir="ltr">
                  {convertInfo.work}
                </p>
                {convertInfo.warning !== "" ? (
                  <Amber
                    text={
                      convertInfo.warning === "aboveHundred" ? T.aboveHundred : T.aboveScale(plainNumber(maxValue))
                    }
                  />
                ) : null}
              </div>
            )}
            {decimalsRow}
          </Card>
        </div>
      ) : null}

      {tab === "target" ? (
        <div className="flex flex-col gap-4">
          <Card title={T.planHeading} hint={T.planHint}>
            <div className="flex flex-wrap gap-3">
              <Field label={T.currentCgpa} value={draft.planCurrent} onChange={(v) => patchDraft({ planCurrent: v })} />
              <Field label={T.earnedCredits} value={draft.planEarned} onChange={(v) => patchDraft({ planEarned: v })} />
              <Field label={T.nextCredits} value={draft.planNext} onChange={(v) => patchDraft({ planNext: v })} />
              <Field label={T.goalCgpa} value={draft.planGoal} onChange={(v) => patchDraft({ planGoal: v })} />
              <Field label={T.scaleMaxLabel} value={settings.scaleMax} onChange={(v) => patch({ scaleMax: v })} />
            </div>
            {maxShortcuts}
            <div className="flex flex-wrap gap-2">
              <Btn label={T.loadExample} onClick={loadExample} />
              <Btn label={T.clearList} kind="ghost" onClick={clearTab} />
            </div>
          </Card>

          <Card title={T.resultHeading}>
            {planInfo.problem !== "" ? (
              <p className="text-sm">{T.planProblems[planInfo.problem] ?? ""}</p>
            ) : (
              <div className="flex flex-col gap-2">
                {planInfo.status === "ok" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Stat wide label={T.neededLabel} value={fixed(planInfo.plan.needed, digits)} />
                  </div>
                ) : null}
                {planInfo.status === "unreachable" ? <Amber text={planInfo.line} /> : null}
                {planInfo.status === "already" ? <p className="text-sm">{planInfo.line}</p> : null}
                <div className="grid grid-cols-2 gap-2">
                  <Stat label={T.bestLabel} value={fixed(planInfo.plan.best, digits)} />
                  <Stat label={T.worstLabel} value={fixed(planInfo.plan.worst, digits)} />
                  <Stat label={T.totalAfter} value={plainNumber(planInfo.plan.total)} />
                </div>
              </div>
            )}
            {decimalsRow}
          </Card>
        </div>
      ) : null}

      <Card title={T.limitsHeading}>
        <ul className="list-disc ps-5 text-sm">
          {T.limits.map((line, i) => (
            <li key={i} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </Card>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-2 rounded-xl border p-2"
        style={{ borderColor: "rgba(128,128,128,0.35)", background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        <div className="px-1 text-sm font-semibold" aria-live="polite">
          {headline !== "" ? headline : T.headlineEmpty}
        </div>
        <div className="flex gap-2 overflow-x-auto">
          <Btn label={T.copyResult} kind="primary" onClick={() => void doCopy()} />
          <Btn label={T.downloadTxt} onClick={doDownload} />
          {canShare ? <Btn label={T.share} onClick={() => void doShare()} /> : null}
          <Btn label={armed ? T.resetAgain : T.resetAll} kind="ghost" onClick={resetAll} />
        </div>
        {notice !== "" ? (
          <p role="status" aria-live="polite" className="px-1 text-sm" style={{ color: noticeBad ? "rgb(239,68,68)" : "inherit" }}>
            {notice}
          </p>
        ) : null}
      </div>
    </div>
  );
}
