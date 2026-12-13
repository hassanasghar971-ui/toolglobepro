"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  COMMON_RATIOS,
  DIAG_UNIT_IDS,
  DPI_CHOICES,
  PAPERS,
  SCREEN_PRESETS,
  SIZE_PRESETS,
  TAB_IDS,
  UNIT_IDS,
  clearForm,
  computeAll,
  defaultForm,
  formatNumber,
  loadForm,
  saveForm,
  toAsciiDigits,
} from "../../lib/aspect-ratio-engine";
import type {
  CropCalc,
  Form,
  PixelsCalc,
  PrintCalc,
  RatioCalc,
  ScreenCalc,
} from "../../lib/aspect-ratio-engine";
import {
  ASPECT_TEXT as T,
  ERROR_TEXT,
  ORIENTATION_TEXT,
  PAPER_NOTE,
  QUALITY_TEXT,
  RATIO_NOTE,
  SCREEN_NAME,
  SIZE_NAME,
  TAB_HINT,
  TAB_TEXT,
} from "../../lib/aspect-ratio-text";

const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const TIMES = " \u00D7 ";

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement("textarea");
    area.value = text;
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

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return legacyCopy(text);
  }
}

function saveFile(name: string, text: string) {
  const parts: BlobPart[] = ["\uFEFF", text];
  const blob = new Blob(parts, { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function num(n: number, max: number): string {
  return formatNumber(n, max);
}

function closestText(id: string, diff: number): string {
  const note = RATIO_NOTE[id] ?? "";
  const gap = diff < 0.005 ? T.exactWord : num(diff, 2) + "% " + T.awayWord;
  return id + " (" + gap + ")" + (note === "" ? "" : " - " + note);
}

function sidesText(left: number, right: number, top: number, bottom: number): string {
  const parts: string[] = [];
  if (left > 0) parts.push(left + " px " + T.left);
  if (right > 0) parts.push(right + " px " + T.right);
  if (top > 0) parts.push(top + " px " + T.top);
  if (bottom > 0) parts.push(bottom + " px " + T.bottom);
  return parts.length === 0 ? "0 px" : parts.join(", ");
}

function sizeLine(w: number, h: number, unit: string, max: number): string {
  return num(w, max) + TIMES + num(h, max) + " " + unit;
}

function ratioReport(c: RatioCalc): string {
  const lines: string[] = [T.reportRatio, ""];
  lines.push(T.originalTitle + ": " + num(c.w, 4) + TIMES + num(c.h, 4));
  lines.push(T.ratioLabel + ": " + c.simple.w + ":" + c.simple.h);
  lines.push(T.decimalLabel + ": " + num(c.decimal, 4));
  lines.push(T.shapeLabel + ": " + (ORIENTATION_TEXT[c.orientation] ?? c.orientation));
  lines.push(T.closestLabel + ": " + closestText(c.closestId, c.closestDiff));
  if (c.hasNew) {
    lines.push(T.newSizeLabel + ": " + num(c.newW, 2) + TIMES + num(c.newH, 2));
    lines.push(T.roundedLabel + ": " + c.newWr + TIMES + c.newHr);
    lines.push(T.scaleLabel + ": " + num(c.scale, 2) + "%");
  }
  lines.push(T.cssLabel + ": " + c.css);
  return lines.join("\n");
}

function cropReport(c: CropCalc, f: Form): string {
  const lines: string[] = [T.reportCrop, ""];
  lines.push(T.photoSizeLabel + ": " + c.w + TIMES + c.h);
  lines.push(T.targetLabel + ": " + f.tw + ":" + f.th);
  if (c.same) {
    lines.push(T.sameRatio);
    return lines.join("\n");
  }
  lines.push("");
  lines.push(T.cropResultTitle);
  lines.push(T.cropSizeLabel + ": " + c.cropW + TIMES + c.cropH);
  lines.push(T.cropStartLabel + ": x " + c.offX + ", y " + c.offY);
  lines.push(
    T.removedLabel + ": " + sidesText(c.offX, c.w - c.cropW - c.offX, c.offY, c.h - c.cropH - c.offY),
  );
  lines.push("");
  lines.push(T.padResultTitle);
  lines.push(T.canvasLabel + ": " + c.padW + TIMES + c.padH);
  lines.push(T.barsLabel + ": " + sidesText(c.padLeft, c.padRight, c.padTop, c.padBottom));
  return lines.join("\n");
}

function paperReport(c: PrintCalc): string {
  const lines: string[] = [T.reportPaper, ""];
  lines.push(T.paperNameLabel + ": " + (c.name === "" ? T.customPaper : c.name));
  lines.push(T.dpiLabel + ": " + num(c.dpi, 2) + " dpi");
  lines.push(T.pixelsAtLabel + " " + num(c.dpi, 2) + " dpi: " + c.wPx + TIMES + c.hPx + " px");
  lines.push(T.sizeMm + ": " + sizeLine(c.wMm, c.hMm, "mm", 2));
  lines.push(T.sizeCm + ": " + sizeLine(c.wCm, c.hCm, "cm", 2));
  lines.push(T.sizeIn + ": " + sizeLine(c.wIn, c.hIn, "in", 2));
  lines.push("");
  lines.push(T.rowsTitle + ":");
  for (const r of c.rows) {
    lines.push(r.dpi + " dpi: " + r.w + TIMES + r.h + " px");
  }
  return lines.join("\n");
}

function pixelsReport(c: PixelsCalc, f: Form): string {
  const lines: string[] = [T.reportPixels, ""];
  lines.push(T.photoSizeLabel + ": " + f.pxw + TIMES + f.pxh + " px");
  lines.push(T.dpiLabel + ": " + num(c.dpi, 2) + " dpi");
  lines.push(T.sizeCm + ": " + sizeLine(c.wCm, c.hCm, "cm", 2));
  lines.push(T.sizeIn + ": " + sizeLine(c.wIn, c.hIn, "in", 2));
  lines.push(T.sizeMm + ": " + sizeLine(c.wMm, c.hMm, "mm", 1));
  lines.push(T.qualityLabel + ": " + (QUALITY_TEXT[c.quality] ?? c.quality));
  lines.push(T.fitsLabel + ": " + (c.fits.length === 0 ? T.fitsNone : c.fits.join(", ")));
  lines.push("");
  lines.push(T.printRowsTitle + ":");
  for (const r of c.rows) {
    lines.push(r.dpi + " dpi: " + sizeLine(r.wCm, r.hCm, "cm", 2) + " (" + sizeLine(r.wIn, r.hIn, "in", 2) + ")");
  }
  return lines.join("\n");
}

function screenReport(c: ScreenCalc, f: Form): string {
  const lines: string[] = [T.reportScreen, ""];
  lines.push(T.diagLabel + ": " + f.diag + " " + f.diagUnit);
  lines.push(T.photoSizeLabel + ": " + f.sw + TIMES + f.sh + " px");
  lines.push(T.ppiLabel + ": " + num(c.ppi, 2) + " PPI");
  lines.push(T.screenSizeLabel + ": " + sizeLine(c.wIn, c.hIn, "in", 2) + " (" + sizeLine(c.wCm, c.hCm, "cm", 2) + ")");
  lines.push(T.pitchLabel + ": " + num(c.pitchMm, 4) + " mm");
  lines.push(T.ratioLabel + ": " + c.ratio.w + ":" + c.ratio.h + " - " + closestText(c.closestId, c.closestDiff));
  lines.push(T.totalLabel + ": " + num(c.totalPx, 0) + " (" + num(c.megapixels, 2) + " MP)");
  return lines.join("\n");
}

function Btn(props: { label: string; kind: string; onClick: () => void; disabled?: boolean }) {
  const cls =
    props.kind === "primary" ? "btn-primary" : props.kind === "secondary" ? "btn-secondary" : "btn-ghost";
  return (
    <button
      type="button"
      className={cls + " " + BTN}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={props.active}
      className="chip min-h-11 shrink-0 whitespace-nowrap"
      style={props.active ? ACTIVE : BORDER}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Card(props: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-base font-semibold">{props.title}</h2>
      {props.children}
    </section>
  );
}

function Field(props: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-sm" htmlFor={props.id}>
      <span className="mb-1 block font-medium">{props.label}</span>
      <input
        id={props.id}
        className="input min-h-11 w-full"
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

function ResultRow(props: {
  label: string;
  value: string;
  copyLabel: string;
  onCopy: (v: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border p-2" style={BORDER}>
      <div className="min-w-0">
        <div className="text-xs opacity-70">{props.label}</div>
        <div className="break-words font-semibold" dir="ltr">
          {props.value}
        </div>
      </div>
      <button type="button" className={"btn-ghost " + BTN} onClick={() => props.onCopy(props.value)}>
        {props.copyLabel}
      </button>
    </div>
  );
}

function Problem(props: { id: string }) {
  if (props.id === "") return null;
  const text = ERROR_TEXT[props.id] ?? props.id;
  if (props.id === "empty") {
    return (
      <div className="rounded-lg border p-3 text-sm" style={BORDER}>
        {text}
      </div>
    );
  }
  return (
    <div role="alert" className="rounded-lg border p-3 text-sm" style={AMBER}>
      {text}
    </div>
  );
}

export default function AspectRatioCalculatorTool() {
  const [f, setF] = useState(() => defaultForm());
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const saveTimer = useRef(0);

  const calc = useMemo(() => computeAll(f), [f]);

  useEffect(() => {
    setF(loadForm());
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => saveForm(f), 300);
    return undefined;
  }, [f, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      window.clearTimeout(saveTimer.current);
    };
  }, []);

  const set = (patch: Partial<Form>) => {
    setF((prev) => ({ ...prev, ...patch }));
  };

  const flash = (message: string, bad?: boolean) => {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4200);
  };

  const copyValue = async (value: string) => {
    const ok = await copyText(value);
    flash(ok ? T.copied : T.copyFailed, !ok);
  };

  const pasteSizes = async (apply: (a: string, b: string) => void) => {
    try {
      const text = toAsciiDigits(await navigator.clipboard.readText());
      const nums = text.match(/\d+(?:[.,]\d+)?/g);
      if (nums === null) {
        flash(T.pasteNone, true);
        return;
      }
      if (nums.length < 2) {
        flash(T.pasteNone, true);
        return;
      }
      apply(nums[0] ?? "", nums[1] ?? "");
    } catch {
      flash(T.pasteBlocked, true);
    }
  };

  const currentReport = (): string => {
    if (f.tab === "ratio") return calc.ratio.hasRatio ? ratioReport(calc.ratio) : "";
    if (f.tab === "crop") return calc.crop.problem === "" ? cropReport(calc.crop, f) : "";
    if (f.tab === "print") {
      if (f.printMode === "paper") return calc.paper.problem === "" ? paperReport(calc.paper) : "";
      return calc.pixels.problem === "" ? pixelsReport(calc.pixels, f) : "";
    }
    return calc.screen.problem === "" ? screenReport(calc.screen, f) : "";
  };

  const headline = (): string => {
    if (f.tab === "ratio") {
      const c = calc.ratio;
      if (!c.hasRatio) return T.barIdle;
      const base = c.simple.w + ":" + c.simple.h;
      return c.hasNew ? base + "  \u2192  " + c.newWr + TIMES + c.newHr : base;
    }
    if (f.tab === "crop") {
      const c = calc.crop;
      return c.problem === "" ? c.cropW + TIMES + c.cropH : T.barIdle;
    }
    if (f.tab === "print") {
      if (f.printMode === "paper") {
        const c = calc.paper;
        return c.problem === "" ? c.wPx + TIMES + c.hPx + " px" : T.barIdle;
      }
      const c = calc.pixels;
      return c.problem === "" ? sizeLine(c.wCm, c.hCm, "cm", 2) : T.barIdle;
    }
    const c = calc.screen;
    return c.problem === "" ? num(c.ppi, 2) + " PPI" : T.barIdle;
  };

  const copyAll = async () => {
    const text = currentReport();
    if (text === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    await copyValue(text);
  };

  const download = () => {
    const text = currentReport();
    if (text === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    saveFile("aspect-ratio-" + f.tab + ".txt", text);
    flash(T.downloaded, false);
  };

  const shareReport = async () => {
    const text = currentReport();
    if (text === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text });
    } catch {
      return;
    }
  };

  const resetAll = () => {
    if (!armed) {
      setArmed(true);
      flash(T.resetArm, false);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    clearForm();
    setF(defaultForm());
    flash(T.resetDone, false);
  };

  const row = (label: string, value: string) => (
    <ResultRow key={label} label={label} value={value} copyLabel={T.copy} onCopy={copyValue} />
  );

  const dpiChips = (value: string, apply: (v: string) => void) => (
    <div className="flex flex-wrap gap-2">
      {DPI_CHOICES.map((d) => (
        <Chip key={d} label={d + " dpi"} active={value === String(d)} onClick={() => apply(String(d))} />
      ))}
    </div>
  );

  const renderRatio = () => {
    const c = calc.ratio;
    const known = f.solve === "height" ? f.w2 : f.h2;
    return (
      <div className="space-y-4">
        <Card title={T.originalTitle}>
          <div className="grid grid-cols-2 gap-3">
            <Field id="ar-w1" label={T.width} value={f.w1} onChange={(v) => set({ w1: v })} />
            <Field id="ar-h1" label={T.height} value={f.h1} onChange={(v) => set({ h1: v })} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn
              label={T.swap}
              kind="ghost"
              onClick={() => set({ w1: f.h1, h1: f.w1, w2: f.h2, h2: f.w2 })}
            />
            <Btn
              label={T.paste}
              kind="ghost"
              onClick={() => {
                void pasteSizes((a, b) => set({ w1: a, h1: b }));
              }}
            />
          </div>
          <div className="text-xs font-medium opacity-70">{T.quickSizes}</div>
          <div className="flex flex-wrap gap-2">
            {SIZE_PRESETS.map((p) => (
              <Chip
                key={p.id}
                label={SIZE_NAME[p.id] ?? p.id}
                active={f.w1 === String(p.w) && f.h1 === String(p.h)}
                onClick={() => set({ w1: String(p.w), h1: String(p.h) })}
              />
            ))}
          </div>
        </Card>

        <Card title={T.newSizeTitle}>
          <div className="flex flex-wrap gap-2">
            <Chip label={T.solveHeight} active={f.solve === "height"} onClick={() => set({ solve: "height" })} />
            <Chip label={T.solveWidth} active={f.solve === "width"} onClick={() => set({ solve: "width" })} />
          </div>
          <Field
            id="ar-new"
            label={f.solve === "height" ? T.newWidth : T.newHeight}
            value={known}
            onChange={(v) => (f.solve === "height" ? set({ w2: v }) : set({ h2: v }))}
          />
        </Card>

        <Problem id={c.problem} />

        {c.hasRatio ? (
          <Card title={T.resultTitle}>
            <div className="space-y-2">
              {row(T.ratioLabel, c.simple.w + ":" + c.simple.h)}
              {row(T.decimalLabel, num(c.decimal, 4))}
              {row(T.shapeLabel, ORIENTATION_TEXT[c.orientation] ?? c.orientation)}
              {row(T.closestLabel, closestText(c.closestId, c.closestDiff))}
              {c.hasNew ? row(T.newSizeLabel, num(c.newW, 2) + TIMES + num(c.newH, 2)) : null}
              {c.hasNew ? row(T.roundedLabel, c.newWr + TIMES + c.newHr) : null}
              {c.hasNew ? row(T.scaleLabel, num(c.scale, 2) + "%") : null}
              {row(T.megapixels, num(c.megapixels, 2) + " MP")}
              {row(T.cssLabel, c.css)}
              {row(T.paddingLabel, "padding-top: " + c.padding + ";")}
            </div>
            {c.hasNew ? <p className="text-xs opacity-70">{T.roundNote}</p> : null}
          </Card>
        ) : null}
      </div>
    );
  };

  const renderCrop = () => {
    const c = calc.crop;
    return (
      <div className="space-y-4">
        <Card title={T.photoTitle}>
          <div className="grid grid-cols-2 gap-3">
            <Field id="ar-cw" label={T.width} value={f.cw} onChange={(v) => set({ cw: v })} />
            <Field id="ar-ch" label={T.height} value={f.ch} onChange={(v) => set({ ch: v })} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn label={T.swap} kind="ghost" onClick={() => set({ cw: f.ch, ch: f.cw })} />
            <Btn
              label={T.paste}
              kind="ghost"
              onClick={() => {
                void pasteSizes((a, b) => set({ cw: a, ch: b }));
              }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {SIZE_PRESETS.map((p) => (
              <Chip
                key={p.id}
                label={SIZE_NAME[p.id] ?? p.id}
                active={f.cw === String(p.w) && f.ch === String(p.h)}
                onClick={() => set({ cw: String(p.w), ch: String(p.h) })}
              />
            ))}
          </div>
        </Card>

        <Card title={T.targetTitle}>
          <div className="grid grid-cols-2 gap-3">
            <Field id="ar-tw" label={T.width} value={f.tw} onChange={(v) => set({ tw: v })} />
            <Field id="ar-th" label={T.height} value={f.th} onChange={(v) => set({ th: v })} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn label={T.flip} kind="ghost" onClick={() => set({ tw: f.th, th: f.tw })} />
          </div>
          <div className="text-xs font-medium opacity-70">{T.commonRatios}</div>
          <div className="flex flex-wrap gap-2">
            {COMMON_RATIOS.map((r) => (
              <Chip
                key={r.id}
                label={r.id}
                active={f.tw === String(r.w) && f.th === String(r.h)}
                onClick={() => set({ tw: String(r.w), th: String(r.h) })}
              />
            ))}
          </div>
        </Card>

        <Problem id={c.problem} />

        {c.problem === "" && c.same ? (
          <div className="rounded-lg border p-3 text-sm" style={BORDER}>
            {T.sameRatio}
          </div>
        ) : null}

        {c.problem === "" && !c.same ? (
          <>
            <Card title={T.cropResultTitle}>
              <div className="space-y-2">
                {row(T.cropSizeLabel, c.cropW + TIMES + c.cropH)}
                {row(T.cropStartLabel, "x " + c.offX + ", y " + c.offY + " (" + T.centred + ")")}
                {row(
                  T.removedLabel,
                  sidesText(c.offX, c.w - c.cropW - c.offX, c.offY, c.h - c.cropH - c.offY),
                )}
              </div>
              {c.cropExact ? null : <p className="text-xs opacity-70">{T.cropRounded}</p>}
            </Card>
            <Card title={T.padResultTitle}>
              <div className="space-y-2">
                {row(T.canvasLabel, c.padW + TIMES + c.padH)}
                {row(T.barsLabel, sidesText(c.padLeft, c.padRight, c.padTop, c.padBottom))}
              </div>
              {c.padExact ? null : <p className="text-xs opacity-70">{T.padRounded}</p>}
            </Card>
          </>
        ) : null}
      </div>
    );
  };

  const renderPaper = () => {
    const c = calc.paper;
    return (
      <div className="space-y-4">
        <Card title={T.paperLabel}>
          <label className="block text-sm" htmlFor="ar-paper">
            <span className="mb-1 block font-medium">{T.paperLabel}</span>
            <select
              id="ar-paper"
              className="input min-h-11 w-full"
              value={f.paperId}
              onChange={(e) => set({ paperId: e.target.value })}
            >
              {PAPERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name + " (" + num(p.wmm, 2) + " x " + num(p.hmm, 2) + " mm)"}
                </option>
              ))}
              <option value="custom">{T.customPaper}</option>
            </select>
          </label>
          {f.paperId !== "custom" && PAPER_NOTE[f.paperId] !== undefined ? (
            <p className="text-xs opacity-70">{PAPER_NOTE[f.paperId]}</p>
          ) : null}
          {f.paperId === "custom" ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field id="ar-cuw" label={T.paperWidth} value={f.cuw} onChange={(v) => set({ cuw: v })} />
                <Field id="ar-cuh" label={T.paperHeight} value={f.cuh} onChange={(v) => set({ cuh: v })} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{T.unitTitle}</span>
                {UNIT_IDS.map((u) => (
                  <Chip key={u} label={u} active={f.unit === u} onClick={() => set({ unit: u })} />
                ))}
              </div>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Chip label={T.portrait} active={f.landscape === "no"} onClick={() => set({ landscape: "no" })} />
            <Chip label={T.landscape} active={f.landscape === "yes"} onClick={() => set({ landscape: "yes" })} />
          </div>
        </Card>

        <Card title={T.dpiTitle}>
          {dpiChips(f.dpi, (v) => set({ dpi: v }))}
          <Field id="ar-dpi" label={T.dpiCustom} value={f.dpi} onChange={(v) => set({ dpi: v })} />
        </Card>

        <Problem id={c.problem} />

        {c.problem === "" ? (
          <>
            <Card title={T.resultTitle}>
              <div className="space-y-2">
                {row(T.pixelsAtLabel + " " + num(c.dpi, 2) + " dpi", c.wPx + TIMES + c.hPx + " px")}
                {row(T.sizeMm, sizeLine(c.wMm, c.hMm, "mm", 2))}
                {row(T.sizeCm, sizeLine(c.wCm, c.hCm, "cm", 2))}
                {row(T.sizeIn, sizeLine(c.wIn, c.hIn, "in", 2))}
              </div>
            </Card>
            <Card title={T.rowsTitle}>
              <div className="space-y-2">
                {c.rows.map((r) => row(r.dpi + " dpi", r.w + TIMES + r.h + " px"))}
              </div>
            </Card>
          </>
        ) : null}
      </div>
    );
  };

  const renderPixels = () => {
    const c = calc.pixels;
    return (
      <div className="space-y-4">
        <Card title={T.pxTitle}>
          <div className="grid grid-cols-2 gap-3">
            <Field id="ar-pxw" label={T.width} value={f.pxw} onChange={(v) => set({ pxw: v })} />
            <Field id="ar-pxh" label={T.height} value={f.pxh} onChange={(v) => set({ pxh: v })} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn label={T.swap} kind="ghost" onClick={() => set({ pxw: f.pxh, pxh: f.pxw })} />
            <Btn
              label={T.paste}
              kind="ghost"
              onClick={() => {
                void pasteSizes((a, b) => set({ pxw: a, pxh: b }));
              }}
            />
          </div>
        </Card>

        <Card title={T.dpiTitle}>
          {dpiChips(f.pxdpi, (v) => set({ pxdpi: v }))}
          <Field id="ar-pxdpi" label={T.dpiCustom} value={f.pxdpi} onChange={(v) => set({ pxdpi: v })} />
        </Card>

        <Problem id={c.problem} />

        {c.problem === "" ? (
          <>
            <Card title={T.resultTitle}>
              <div className="space-y-2">
                {row(T.sizeCm, sizeLine(c.wCm, c.hCm, "cm", 2))}
                {row(T.sizeIn, sizeLine(c.wIn, c.hIn, "in", 2))}
                {row(T.sizeMm, sizeLine(c.wMm, c.hMm, "mm", 1))}
                {row(T.fitsLabel, c.fits.length === 0 ? T.fitsNone : c.fits.join(", "))}
              </div>
              <div className="rounded-lg border p-3 text-sm" style={BORDER}>
                <span className="font-medium">{T.qualityLabel}: </span>
                {QUALITY_TEXT[c.quality] ?? c.quality}
              </div>
            </Card>
            <Card title={T.printRowsTitle}>
              <div className="space-y-2">
                {c.rows.map((r) =>
                  row(
                    r.dpi + " dpi",
                    sizeLine(r.wCm, r.hCm, "cm", 2) + " (" + sizeLine(r.wIn, r.hIn, "in", 2) + ")",
                  ),
                )}
              </div>
            </Card>
          </>
        ) : null}
      </div>
    );
  };

  const renderScreen = () => {
    const c = calc.screen;
    return (
      <div className="space-y-4">
        <Card title={T.diagLabel}>
          <Field id="ar-diag" label={T.diagLabel} value={f.diag} onChange={(v) => set({ diag: v })} />
          <div className="flex flex-wrap gap-2">
            {DIAG_UNIT_IDS.map((u) => (
              <Chip key={u} label={u} active={f.diagUnit === u} onClick={() => set({ diagUnit: u })} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field id="ar-sw" label={T.resW} value={f.sw} onChange={(v) => set({ sw: v })} />
            <Field id="ar-sh" label={T.resH} value={f.sh} onChange={(v) => set({ sh: v })} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn label={T.swap} kind="ghost" onClick={() => set({ sw: f.sh, sh: f.sw })} />
            <Btn
              label={T.paste}
              kind="ghost"
              onClick={() => {
                void pasteSizes((a, b) => set({ sw: a, sh: b }));
              }}
            />
          </div>
          <div className="text-xs font-medium opacity-70">{T.screensTitle}</div>
          <div className="flex flex-wrap gap-2">
            {SCREEN_PRESETS.map((p) => (
              <Chip
                key={p.id}
                label={SCREEN_NAME[p.id] ?? p.id}
                active={f.diag === String(p.diag) && f.diagUnit === "in" && f.sw === String(p.w) && f.sh === String(p.h)}
                onClick={() => set({ diag: String(p.diag), diagUnit: "in", sw: String(p.w), sh: String(p.h) })}
              />
            ))}
          </div>
        </Card>

        <Problem id={c.problem} />

        {c.problem === "" ? (
          <Card title={T.resultTitle}>
            <div className="space-y-2">
              {row(T.ppiLabel, num(c.ppi, 2) + " PPI")}
              {row(T.screenSizeLabel, sizeLine(c.wIn, c.hIn, "in", 2) + " (" + sizeLine(c.wCm, c.hCm, "cm", 2) + ")")}
              {row(T.pitchLabel, num(c.pitchMm, 4) + " mm")}
              {row(T.ratioLabel, c.ratio.w + ":" + c.ratio.h + " - " + closestText(c.closestId, c.closestDiff))}
              {row(T.totalLabel, num(c.totalPx, 0) + " (" + num(c.megapixels, 2) + " MP)")}
            </div>
          </Card>
        ) : null}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-80">{T.lead}</p>

      <div className="flex gap-2 overflow-x-auto" role="tablist">
        {TAB_IDS.map((id) => (
          <Chip key={id} label={TAB_TEXT[id] ?? id} active={f.tab === id} onClick={() => set({ tab: id })} />
        ))}
      </div>
      <p className="text-sm opacity-80">{TAB_HINT[f.tab] ?? ""}</p>

      {f.tab === "ratio" ? renderRatio() : null}
      {f.tab === "crop" ? renderCrop() : null}
      {f.tab === "print" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Chip label={T.modePaper} active={f.printMode === "paper"} onClick={() => set({ printMode: "paper" })} />
            <Chip label={T.modePixels} active={f.printMode === "pixels"} onClick={() => set({ printMode: "pixels" })} />
          </div>
          {f.printMode === "paper" ? renderPaper() : renderPixels()}
        </div>
      ) : null}
      {f.tab === "screen" ? renderScreen() : null}

      <section className="card p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line, i) => (
            <li key={i} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </section>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-2 rounded-xl border p-2"
        style={{
          borderColor: "rgba(128,128,128,0.35)",
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
        }}
      >
        <div className="truncate px-1 text-sm font-semibold" dir="ltr">
          {headline()}
        </div>
        <div
          className="min-h-5 px-1 text-xs"
          role="status"
          aria-live="polite"
          style={noticeBad ? { color: "rgb(239,68,68)" } : undefined}
        >
          {notice}
        </div>
        <div className="flex gap-2 overflow-x-auto">
          <Btn
            label={T.copyResults}
            kind="primary"
            onClick={() => {
              void copyAll();
            }}
          />
          <Btn label={T.download} kind="secondary" onClick={download} />
          {canShare ? (
            <Btn
              label={T.share}
              kind="secondary"
              onClick={() => {
                void shareReport();
              }}
            />
          ) : null}
          <Btn label={armed ? T.resetConfirm : T.resetAll} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
