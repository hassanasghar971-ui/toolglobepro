"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ACTIVITIES,
  DEFAULT_PROFILE,
  LB_PER_KG,
  LOG_KEY,
  MAX_LOG,
  PACES,
  SETTINGS_KEY,
  buildCsv,
  buildSummary,
  calculate,
  cleanLog,
  cleanSettings,
  convertProfile,
  exampleProfile,
  fmt1,
  fmtInt,
  formatRange,
  formatWeight,
  formatWeightBoth,
  makeLogEntry,
} from "../../lib/health-calc-engine";
import type { LogEntry, Profile } from "../../lib/health-calc-engine";

const TABS = [
  { key: "bmi", label: "BMI" },
  { key: "calories", label: "Calories" },
  { key: "bodyfat", label: "Body fat" },
  { key: "ideal", label: "Ideal weight" },
  { key: "log", label: "My log" },
];

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };

const ICON_COPY = "M9 9h11v11H9z M5 15V4h11";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_SHARE = "M12 3v12 M7 8l5-5 5 5 M5 15v6h14v-6";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14";
const ICON_SPARK = "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z";
const ICON_REFRESH = "M20 12a8 8 0 1 1-3-6.2 M20 4v5h-5";
const ICON_SAVE = "M5 4h12l2 2v14H5z M8 4v5h8V4 M8 20v-6h8v6";

function Svg(props: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={props.d} />
    </svg>
  );
}

function Btn(props: {
  label: string;
  icon: string;
  kind: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const kindClass =
    props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button
      type="button"
      className={BTN + " " + kindClass}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      {props.icon === "" ? null : <Svg d={props.icon} />}
      <span>{props.label}</span>
    </button>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.active}
      style={props.active ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Field(props: {
  id: string;
  label: string;
  value: string;
  unit: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="mb-1 block text-sm font-medium">
        {props.label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={props.id}
          type="text"
          inputMode="decimal"
          className="input w-full"
          value={props.value}
          placeholder={props.placeholder}
          autoComplete="off"
          onChange={(e) => props.onChange(e.target.value.slice(0, 8))}
        />
        <span className="shrink-0 text-sm opacity-80">{props.unit}</span>
      </div>
    </div>
  );
}

function Stat(props: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border p-3" style={borderStyle}>
      <div className="text-xs opacity-80">{props.label}</div>
      <div className="text-xl font-semibold">{props.value}</div>
      {props.hint ? <div className="mt-1 text-xs opacity-80">{props.hint}</div> : null}
    </div>
  );
}

async function copyText(text: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older method */
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function twoDigits(n: number): string {
  return ("0" + n).slice(-2);
}

function todayText(): string {
  const d = new Date();
  return d.getFullYear() + "-" + twoDigits(d.getMonth() + 1) + "-" + twoDigits(d.getDate());
}

function paceText(factor: number, units: string): string {
  if (units === "metric") {
    return String(factor) + " kg a week";
  }
  return String(Math.round(factor * LB_PER_KG * 2) / 2) + " lb a week";
}

export default function BmiCalculatorTool() {
  const [p, setP] = useState(DEFAULT_PROFILE);
  const [log, setLog] = useState([] as LogEntry[]);
  const [tab, setTab] = useState("bmi");
  const [armed, setArmed] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [loaded, setLoaded] = useState(false);
  const resultsRef = useRef(null as unknown as HTMLDivElement);
  const noticeTimer = useRef(0);

  useEffect(() => {
    try {
      const rawSettings = window.localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) {
        const s = cleanSettings(JSON.parse(rawSettings));
        setP((prev) => ({ ...prev, ...s }));
      }
      const rawLog = window.localStorage.getItem(LOG_KEY);
      if (rawLog) {
        setLog(cleanLog(JSON.parse(rawLog)));
      }
    } catch {
      setP(DEFAULT_PROFILE);
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      const settings = {
        units: p.units,
        sex: p.sex,
        scale: p.scale,
        activity: p.activity,
        goal: p.goal,
        pace: p.pace,
      };
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      window.localStorage.setItem(LOG_KEY, JSON.stringify(log));
    } catch {
      return undefined;
    }
    return undefined;
  }, [p.units, p.sex, p.scale, p.activity, p.goal, p.pace, log, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (armed === "") return undefined;
    const id = window.setTimeout(() => setArmed(""), 5000);
    return () => window.clearTimeout(id);
  }, [armed]);

  const flash = (text: string, bad?: boolean) => {
    setNotice({ text, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  };

  const patch = (change: Partial<Profile>) => {
    setP({ ...p, ...change });
  };

  const report = useMemo(() => calculate(p), [p]);
  const metric = p.units === "metric";
  const male = p.sex === "male";
  const lenUnit = metric ? "cm" : "in";

  const needReport = () => {
    if (!report.ok) {
      flash("Fill in your age, height and weight first.", true);
      return false;
    }
    return true;
  };

  const loadExample = () => {
    setP(exampleProfile(p));
    setTab("bmi");
    flash("Example loaded: a 30-year-old man, 175 cm, 82 kg.");
    window.setTimeout(() => {
      const el = resultsRef.current;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 80);
  };

  const clearInputs = () => {
    setP({
      ...p,
      age: "",
      heightCm: "",
      heightFt: "",
      heightIn: "",
      weight: "",
      waist: "",
      neck: "",
      hip: "",
    });
    flash("Inputs cleared.");
  };

  const resetAll = () => {
    if (armed !== "reset") {
      setArmed("reset");
      flash("Tap Reset inputs and settings again to confirm.");
      return;
    }
    setP(DEFAULT_PROFILE);
    setTab("bmi");
    setArmed("");
    flash("Inputs and settings were reset. Your log was kept.");
  };

  const copySummary = async () => {
    if (!needReport()) return;
    const ok = await copyText(buildSummary(p, report));
    flash(ok ? "Summary copied." : "Copy was blocked by the browser.", !ok);
  };

  const downloadTxt = () => {
    if (!needReport()) return;
    saveBlob(
      "health-summary.txt",
      new Blob([buildSummary(p, report)], { type: "text/plain;charset=utf-8" }),
    );
    flash("Downloaded health-summary.txt");
  };

  const shareSummary = async () => {
    if (!needReport()) return;
    try {
      await navigator.share({ title: "Health summary", text: buildSummary(p, report) });
    } catch {
      return;
    }
  };

  const saveToLog = () => {
    if (!needReport()) return;
    const entry = makeLogEntry(report, todayText());
    const rest = log.filter((e) => e.date !== entry.date);
    const next = [entry]
      .concat(rest)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
      .slice(0, MAX_LOG);
    setLog(next);
    flash("Saved to your log for " + entry.date + ".");
  };

  const downloadCsv = () => {
    if (log.length === 0) {
      flash("The log is empty. Save a result first.", true);
      return;
    }
    saveBlob(
      "health-log.csv",
      new Blob(["\uFEFF" + buildCsv(log)], { type: "text/csv;charset=utf-8" }),
    );
    flash("Downloaded health-log.csv");
  };

  const clearLog = () => {
    if (log.length === 0) {
      flash("The log is already empty.");
      return;
    }
    if (armed !== "log") {
      setArmed("log");
      flash("Tap Clear log again to confirm.");
      return;
    }
    setLog([]);
    setArmed("");
    flash("Log cleared.");
  };

  const removeEntry = (date: string) => {
    setLog(log.filter((e) => e.date !== date));
  };

  const gaugePos = Math.min(100, Math.max(0, ((report.bmi - 15) / 25) * 100));
  const goalWord =
    p.goal === "lose" ? "to lose weight" : p.goal === "gain" ? "to gain weight" : "to keep your weight";

  let changeText = "";
  const newest = log[0];
  const oldest = log[log.length - 1];
  if (newest && oldest && log.length >= 2) {
    const diff = newest.weightKg - oldest.weightKg;
    const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
    const amount = metric
      ? fmt1(Math.abs(diff)) + " kg"
      : fmt1(Math.abs(diff) * LB_PER_KG) + " lb";
    changeText = "Since " + oldest.date + ": " + sign + amount;
  }

  return (
    <div className="space-y-4">
      <section className="card space-y-4 p-4" aria-label="Your details">
        <div className="flex flex-wrap gap-2">
          <Btn label="Load example" icon={ICON_SPARK} kind="secondary" onClick={loadExample} />
          <Btn label="Clear inputs" icon={ICON_TRASH} kind="ghost" onClick={clearInputs} />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Units</p>
          <div className="flex flex-wrap gap-2">
            <Chip
              label="Metric (kg, cm)"
              active={metric}
              onClick={() => setP(convertProfile(p, "metric"))}
            />
            <Chip
              label="Imperial (lb, ft, in)"
              active={!metric}
              onClick={() => setP(convertProfile(p, "imperial"))}
            />
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Sex (used by the formulas)</p>
          <div className="flex flex-wrap gap-2">
            <Chip label="Male" active={male} onClick={() => patch({ sex: "male" })} />
            <Chip label="Female" active={!male} onClick={() => patch({ sex: "female" })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field
            id="bmi-age"
            label="Age"
            value={p.age}
            unit="years"
            placeholder="30"
            onChange={(v) => patch({ age: v })}
          />
          <Field
            id="bmi-weight"
            label="Weight"
            value={p.weight}
            unit={metric ? "kg" : "lb"}
            placeholder={metric ? "70" : "154"}
            onChange={(v) => patch({ weight: v })}
          />
          {metric ? (
            <Field
              id="bmi-height-cm"
              label="Height"
              value={p.heightCm}
              unit="cm"
              placeholder="170"
              onChange={(v) => patch({ heightCm: v })}
            />
          ) : (
            <>
              <Field
                id="bmi-height-ft"
                label="Height"
                value={p.heightFt}
                unit="ft"
                placeholder="5"
                onChange={(v) => patch({ heightFt: v })}
              />
              <Field
                id="bmi-height-in"
                label="and"
                value={p.heightIn}
                unit="in"
                placeholder="7"
                onChange={(v) => patch({ heightIn: v })}
              />
            </>
          )}
        </div>
      </section>

      <section className="card space-y-3 p-4" aria-label="Body measurements">
        <h2 className="text-base font-semibold">Body measurements (optional, for body fat)</h2>
        <p className="text-sm opacity-80">
          Waist: at the navel (women: the narrowest point). Neck: just below the voice box. Hip: the
          widest point. Use a soft tape and breathe out normally.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field
            id="bmi-waist"
            label="Waist"
            value={p.waist}
            unit={lenUnit}
            placeholder={metric ? "85" : "33"}
            onChange={(v) => patch({ waist: v })}
          />
          <Field
            id="bmi-neck"
            label="Neck"
            value={p.neck}
            unit={lenUnit}
            placeholder={metric ? "37" : "14.5"}
            onChange={(v) => patch({ neck: v })}
          />
          {male ? null : (
            <Field
              id="bmi-hip"
              label="Hip"
              value={p.hip}
              unit={lenUnit}
              placeholder={metric ? "95" : "37"}
              onChange={(v) => patch({ hip: v })}
            />
          )}
        </div>
      </section>

      <section className="card space-y-4 p-4" aria-label="Your goal">
        <h2 className="text-base font-semibold">Activity, goal and BMI scale</h2>
        <div>
          <label htmlFor="bmi-activity" className="mb-1 block text-sm font-medium">
            How active are you?
          </label>
          <select
            id="bmi-activity"
            className="input w-full"
            value={p.activity}
            onChange={(e) => patch({ activity: e.target.value })}
          >
            {ACTIVITIES.map((a) => (
              <option key={a.key} value={a.key}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Your goal</p>
          <div className="flex flex-wrap gap-2">
            <Chip label="Lose weight" active={p.goal === "lose"} onClick={() => patch({ goal: "lose" })} />
            <Chip
              label="Keep weight"
              active={p.goal === "maintain"}
              onClick={() => patch({ goal: "maintain" })}
            />
            <Chip label="Gain weight" active={p.goal === "gain"} onClick={() => patch({ goal: "gain" })} />
          </div>
        </div>
        {p.goal === "maintain" ? null : (
          <div>
            <p className="mb-2 text-sm font-medium">Pace</p>
            <div className="flex flex-wrap gap-2">
              {PACES.map((c) => (
                <Chip
                  key={c.key}
                  label={c.label + ", " + paceText(c.factor, p.units)}
                  active={p.pace === c.key}
                  onClick={() => patch({ pace: c.key })}
                />
              ))}
            </div>
          </div>
        )}
        <div>
          <p className="mb-2 text-sm font-medium">BMI scale</p>
          <div className="flex flex-wrap gap-2">
            <Chip label="WHO (standard)" active={p.scale === "who"} onClick={() => patch({ scale: "who" })} />
            <Chip
              label="Asian cut-offs"
              active={p.scale === "asian"}
              onClick={() => patch({ scale: "asian" })}
            />
          </div>
        </div>
      </section>

      <section ref={resultsRef} className="card space-y-3 p-4" aria-label="Results">
        <h2 className="text-base font-semibold">Your results</h2>
        {report.ok ? (
          <div className="text-2xl font-semibold">
            BMI {fmt1(report.bmi)} · {report.bmiLabel}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Chip
              key={t.key}
              label={t.key === "log" ? t.label + " (" + log.length + ")" : t.label}
              active={tab === t.key}
              onClick={() => setTab(t.key)}
            />
          ))}
        </div>

        {tab !== "log" && !report.ok ? (
          <div className="space-y-2">
            {report.errors.map((m) => (
              <div key={m} role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
                {m}
              </div>
            ))}
            {report.missing ? (
              <p className="text-sm opacity-80">
                Add your age, height and weight above and the results appear here as you type. Or tap
                Load example.
              </p>
            ) : null}
          </div>
        ) : null}

        {report.ok && tab !== "log"
          ? report.notes.map((m) => (
              <div key={m} role="status" className="rounded-lg border p-3 text-sm" style={amberStyle}>
                {m}
              </div>
            ))
          : null}

        {tab === "bmi" && report.ok ? (
          <div className="space-y-3">
            <div
              className="relative mt-3 h-3 rounded-full"
              style={{
                background:
                  "linear-gradient(to right, #60a5fa 0%, #22c55e 14%, #22c55e 40%, #f59e0b 60%, #ef4444 100%)",
              }}
              aria-hidden="true"
            >
              <div
                className="absolute -top-1 h-5 w-1.5 rounded bg-current"
                style={{ left: gaugePos + "%", transform: "translateX(-50%)" }}
              />
            </div>
            <p className="text-xs opacity-80">
              The colour bar runs from BMI 15 to 40 and follows the WHO scale.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Your BMI" value={fmt1(report.bmi)} hint={report.bmiLabel} />
              <Stat
                label="Your weight"
                value={formatWeight(report.weightKg, p.units)}
                hint={formatWeightBoth(report.weightKg)}
              />
            </div>
            <Stat
              label="Healthy weight range for your height"
              value={formatRange(report.rangeLow, report.rangeHigh)}
            />
            {report.rangeAction === "in" ? (
              <p className="text-sm">You are inside the healthy range for your height.</p>
            ) : (
              <p className="text-sm">
                To reach the range, {report.rangeAction === "lose" ? "lose" : "gain"} about{" "}
                {formatWeightBoth(report.rangeAmountKg)}.
              </p>
            )}
          </div>
        ) : null}

        {tab === "calories" && report.ok ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Resting (BMR)" value={fmtInt(report.bmr)} hint="calories a day at rest" />
              <Stat label="Maintenance" value={fmtInt(report.tdee)} hint="calories a day, your activity" />
            </div>
            <Stat
              label={"Daily target " + goalWord}
              value={fmtInt(report.target) + " calories"}
              hint={
                p.goal === "maintain"
                  ? "Same as maintenance"
                  : fmtInt(Math.abs(report.target - report.tdee)) +
                    (report.target < report.tdee ? " below" : " above") +
                    " maintenance"
              }
            />
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Protein" value={report.protein + " g"} />
              <Stat label="Carbs" value={report.carbs + " g"} />
              <Stat label="Fat" value={report.fat + " g"} />
            </div>
            <p className="text-xs opacity-80">
              The split is a simple 25% protein, 45% carbs and 30% fat of the daily target.
            </p>
            {report.weeks > 0 ? (
              <p className="text-sm">
                At this pace you could reach the healthy weight range in about {report.weeks} weeks.
              </p>
            ) : null}
          </div>
        ) : null}

        {tab === "bodyfat" && report.ok ? (
          report.hasBodyFat ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Body fat" value={fmt1(report.bodyFat) + "%"} hint={report.bodyFatLabel} />
                <Stat label="Fat mass" value={formatWeight(report.fatMassKg, p.units)} />
              </div>
              <Stat label="Lean mass" value={formatWeight(report.leanMassKg, p.units)} />
              <p className="text-xs opacity-80">
                US Navy tape-measure method. It is an estimate and can be off by several percentage
                points.
              </p>
            </div>
          ) : (
            <p className="text-sm opacity-80">
              Add your waist and neck{male ? "" : " and hip"} in the measurements card above to see
              an estimate of body fat, fat mass and lean mass.
            </p>
          )
        ) : null}

        {tab === "ideal" && report.ok ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {report.ideal.map((item) => (
                <Stat key={item.name} label={item.name + " formula"} value={formatWeight(item.kg, p.units)} />
              ))}
            </div>
            <p className="text-sm">
              Healthy BMI range for your height: {formatRange(report.rangeLow, report.rangeHigh)}.
            </p>
            <p className="text-xs opacity-80">
              These older formulas only use height and sex, so they disagree by a few kilograms. Treat
              them as rough guides.
            </p>
          </div>
        ) : null}

        {tab === "log" ? (
          <div className="space-y-3">
            <p className="text-sm opacity-80">
              Save a result to follow your progress. There is one entry per day, and saving again on
              the same day replaces it. The log stays in this browser only.
            </p>
            <div className="flex flex-wrap gap-2">
              <Btn label="Save to log" icon={ICON_SAVE} kind="primary" onClick={saveToLog} />
              <Btn label="Download .csv" icon={ICON_DOWNLOAD} kind="secondary" onClick={downloadCsv} />
              <Btn
                label={armed === "log" ? "Tap again to confirm" : "Clear log"}
                icon={ICON_TRASH}
                kind="ghost"
                onClick={clearLog}
              />
            </div>
            {changeText === "" ? null : <p className="text-sm font-medium">{changeText}</p>}
            {log.length === 0 ? (
              <p className="text-sm opacity-80">No entries yet.</p>
            ) : (
              <ul className="max-h-96 space-y-2 overflow-auto">
                {log.map((e) => (
                  <li
                    key={e.date}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                    style={borderStyle}
                  >
                    <div>
                      <div className="font-medium">{e.date}</div>
                      <div className="text-sm opacity-80">
                        {formatWeight(e.weightKg, p.units)} · BMI {fmt1(e.bmi)} · {e.label}
                        {e.bodyFat < 0 ? "" : " · " + fmt1(e.bodyFat) + "% fat"}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-ghost min-h-11 px-3 text-sm"
                      onClick={() => removeEntry(e.date)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </section>

      <section className="card space-y-2 p-4" aria-label="Limits">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>For adults aged 18 to 100. It is not for children, teens or pregnancy.</li>
          <li>BMI ignores muscle, bone and body shape, so it can mislead athletes and very muscular people.</li>
          <li>Calories use the Mifflin-St Jeor formula with an activity multiplier. Real needs vary by person.</li>
          <li>Weight loss targets never drop below 1,200 calories (women) or 1,500 (men).</li>
          <li>Body fat uses the US Navy tape method and is only an estimate.</li>
          <li>Height 100 to 250 cm, weight 25 to 400 kg, up to 100 saved log entries.</li>
          <li>These are estimates, not medical advice. Please ask a doctor before big diet changes.</li>
          <li>Nothing is uploaded. Your measurements are not remembered. Only settings and entries you save are kept in this browser.</li>
        </ul>
        <Btn
          label={armed === "reset" ? "Tap again to confirm" : "Reset inputs and settings"}
          icon={ICON_REFRESH}
          kind="ghost"
          onClick={resetAll}
        />
      </section>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        {report.ok ? (
          <p className="mb-2 text-sm font-medium">
            BMI {fmt1(report.bmi)} ({report.bmiLabel}) · {fmtInt(report.target)} calories a day
          </p>
        ) : null}
        {notice.text === "" ? null : (
          <p
            role="status"
            className="mb-2 text-sm"
            style={notice.bad ? { color: "#ef4444" } : undefined}
          >
            {notice.text}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Btn label="Copy summary" icon={ICON_COPY} kind="primary" onClick={copySummary} />
          <Btn label="Download .txt" icon={ICON_DOWNLOAD} kind="secondary" onClick={downloadTxt} />
          <Btn label="Save to log" icon={ICON_SAVE} kind="secondary" onClick={saveToLog} />
          {canShare ? <Btn label="Share" icon={ICON_SHARE} kind="secondary" onClick={shareSummary} /> : null}
        </div>
      </div>
    </div>
  );
}
