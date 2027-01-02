// File path: components/tools/FractionCalculatorTool.tsx (verify exact path in your repo)
"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ClipboardEvent, CSSProperties } from "react";
import {
  DEN_LIMITS,
  OP_IDS,
  TAB_IDS,
  cleanDecimalText,
  cleanSettings,
  compute,
  decodeForm,
  digitsOnly,
  emptyForm,
  encodeForm,
  operandLabel,
} from "../../lib/fraction-calculator-engine";
import type { Form, Operand, Settings } from "../../lib/fraction-calculator-engine";
import { T } from "../../lib/fraction-calculator-text";
const KEY = "tgp-fraction-calculator-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER: CSSProperties = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE: CSSProperties = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER: CSSProperties = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED: CSSProperties = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BAR: CSSProperties = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};
const PASTE_RE = /^\s*([-\u2212])?\s*(?:(\d{1,4})\s+)?(\d{1,4})\s*\/\s*(\d{1,4})\s*$/;
function pad2(n: number): string {
  return n < 10 ? "0" + String(n) : String(n);
}
function cloneOperand(o: Operand): Operand {
  return { neg: o.neg, whole: o.whole, top: o.top, bottom: o.bottom };
}
function cloneForm(f: Form): Form {
  return {
    tab: f.tab,
    op: f.op,
    maxBottom: f.maxBottom,
    a: cloneOperand(f.a),
    b: cloneOperand(f.b),
    s: cloneOperand(f.s),
    dec: f.dec,
  };
}
function OperandBox(props: { id: string; title: string; value: Operand; onChange: (v: Operand) => void }) {
  const v = props.value;
  const onPaste = (e: ClipboardEvent<HTMLDivElement>): void => {
    const m = PASTE_RE.exec(e.clipboardData.getData("text"));
    if (!m) return;
    e.preventDefault();
    props.onChange({
      neg: Boolean(m[1]),
      whole: m[2] ?? "",
      top: m[3] ?? "",
      bottom: m[4] ?? "",
    });
  };
  return (
    <fieldset className="min-w-0 space-y-2 border-0 p-0">
      <legend className="mb-1 text-sm font-medium">{props.title}</legend>
      <div className="grid grid-cols-3 items-end gap-2" onPaste={onPaste}>
        <div>
          <label htmlFor={props.id + "-w"} className="mb-1 block text-xs">
            {T.wholeLabel}
          </label>
          <input
            id={props.id + "-w"}
            type="text"
            inputMode="numeric"
            dir="ltr"
            maxLength={4}
            className="input min-h-11 w-full text-base"
            value={v.whole}
            onChange={(e) => props.onChange({ ...v, whole: digitsOnly(e.target.value) })}
          />
        </div>
        <div>
          <label htmlFor={props.id + "-t"} className="mb-1 block text-xs">
            {T.topLabel}
          </label>
          <input
            id={props.id + "-t"}
            type="text"
            inputMode="numeric"
            dir="ltr"
            maxLength={4}
            className="input min-h-11 w-full text-base"
            value={v.top}
            onChange={(e) => props.onChange({ ...v, top: digitsOnly(e.target.value) })}
          />
        </div>
        <div>
          <label htmlFor={props.id + "-b"} className="mb-1 block text-xs">
            {T.bottomLabel}
          </label>
          <input
            id={props.id + "-b"}
            type="text"
            inputMode="numeric"
            dir="ltr"
            maxLength={4}
            className="input min-h-11 w-full text-base"
            value={v.bottom}
            onChange={(e) => props.onChange({ ...v, bottom: digitsOnly(e.target.value) })}
          />
        </div>
      </div>
      <button
        type="button"
        aria-pressed={v.neg}
        className={BTN + " chip border px-3"}
        style={v.neg ? ACTIVE : BORDER}
        onClick={() => props.onChange({ ...v, neg: !v.neg })}
      >
        {T.negLabel}
      </button>
    </fieldset>
  );
}
function InfoRow(props: { label: string; value: string; note: string; onCopy: (text: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b py-2" style={BORDER}>
      <div className="min-w-0 text-start">
        <p className="text-xs opacity-80">{props.label}</p>
        <p className="break-words font-semibold" dir="ltr">
          {props.value}
        </p>
        {props.note !== "" && <p className="text-xs opacity-80">{props.note}</p>}
      </div>
      <button
        type="button"
        className={BTN + " btn-secondary px-3"}
        aria-label={T.copyBtn + ": " + props.label}
        onClick={() => props.onCopy(props.value)}
      >
        {T.copyBtn}
      </button>
    </div>
  );
}
export default function FractionCalculatorTool() {
  const [f, setF] = useState(emptyForm());
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const undoRef = useRef(new Array<Form>());
  const armTimer = useRef(0);
  const goTimer = useRef(0);
  const resultRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    let fromLink = false;
    try {
      const hash = window.location.hash;
      if (hash.indexOf("#s=") === 0) {
        const d = decodeForm(decodeURIComponent(hash.slice(3)));
        if (d.ok) {
          setF(d.form);
          fromLink = true;
        }
      }
    } catch {
      /* the link could not be read, so it is ignored */
    }
    if (!fromLink) {
      try {
        const raw = window.localStorage.getItem(KEY);
        if (raw) {
          const s = cleanSettings(JSON.parse(raw) as Partial<Settings>);
          setF((p) => ({ ...p, tab: s.tab, op: s.op, maxBottom: s.maxBottom }));
        }
      } catch {
        /* saved settings could not be read, defaults stay */
      }
    } else {
      setNotice(T.linkLoaded);
    }
    setLoaded(true);
    return undefined;
  }, []);
  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ tab: f.tab, op: f.op, maxBottom: f.maxBottom }));
        const d = new Date();
        setSavedAt(pad2(d.getHours()) + ":" + pad2(d.getMinutes()));
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [loaded, f.tab, f.op, f.maxBottom]);
  useEffect(() => {
    if (notice === "") return undefined;
    const id = window.setTimeout(() => setNotice(""), 6000);
    return () => window.clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    return () => {
      window.clearTimeout(armTimer.current);
      window.clearTimeout(goTimer.current);
    };
  }, []);
  const view = useMemo(() => {
    try {
      return { failed: false, v: compute(f) };
    } catch {
      return { failed: true, v: compute(emptyForm()) };
    }
  }, [f]);
  const v = view.v;
  const ok = !view.failed && v.problem === "";
  const isEmpty = !view.failed && v.problem === "empty";
  const labelA = operandLabel(f.a);
  const labelB = operandLabel(f.b);
  let headline: string = T.barPrompt;
  if (ok) {
    if (f.tab === "calc") {
      headline =
        f.op === "cmp"
          ? labelA + " " + T.cmpShort(v.cmp) + " " + labelB
          : labelA + " " + (T.opSymbols[f.op] ?? "") + " " + labelB + " = " + v.answer;
    } else if (f.tab === "simplify") {
      headline = operandLabel(f.s) + " = " + v.answer;
    } else {
      headline = f.dec.trim() + " = " + v.answer;
    }
  }
  const summary = ok
    ? headline +
      "\n" +
      v.rows.map((r) => (T.rowLabels[r.id] ?? r.id) + ": " + r.value).join("\n")
    : "";
  const problemText =
    v.problem === "" || isEmpty
      ? ""
      : (v.which !== "" ? (T.which[v.which] ?? "") + ": " : "") + (T.problems[v.problem] ?? "");
  const upd = (patch: Partial<Form>): void => {
    setF((p) => ({ ...p, ...patch }));
  };
  const copyText = async (text: string): Promise<void> => {
    try {
      if (typeof navigator === "undefined" || typeof navigator.clipboard === "undefined") {
        setNotice(T.copyFail);
        return;
      }
      await navigator.clipboard.writeText(text);
      setNotice(T.copied);
    } catch {
      setNotice(T.copyFail);
    }
  };
  const goToResult = (): void => {
    window.clearTimeout(goTimer.current);
    goTimer.current = window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 50);
  };
  const pushUndo = (): void => {
    undoRef.current.push(cloneForm(f));
    if (undoRef.current.length > 10) undoRef.current.shift();
    setCanUndo(true);
  };
  const onUndo = (): void => {
    const s = undoRef.current.pop();
    if (s) {
      setF(s);
      setNotice(T.undone);
    }
    setCanUndo(undoRef.current.length > 0);
  };
  const onExample = (): void => {
    pushUndo();
    setF((p) => {
      if (p.tab === "simplify") return { ...p, s: { neg: false, whole: "2", top: "6", bottom: "8" } };
      if (p.tab === "decimal") return { ...p, dec: "0.333333" };
      return {
        ...p,
        op: "add",
        a: { neg: false, whole: "", top: "3", bottom: "4" },
        b: { neg: false, whole: "", top: "5", bottom: "6" },
      };
    });
    setNotice(T.exampleDone);
    goToResult();
  };
  const onSwap = (): void => {
    pushUndo();
    setF((p) => ({ ...p, a: cloneOperand(p.b), b: cloneOperand(p.a) }));
    setNotice(T.swapDone);
  };
  const onReset = (): void => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      setNotice(T.resetAsk);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    setF((p) => ({ ...emptyForm(), tab: p.tab, op: p.op, maxBottom: p.maxBottom }));
    setNotice(T.resetDone);
  };
  const onShare = async (): Promise<void> => {
    try {
      if (typeof navigator === "undefined" || typeof navigator.clipboard === "undefined") {
        setNotice(T.copyFail);
        return;
      }
      const url = window.location.origin + window.location.pathname + "#s=" + encodeURIComponent(encodeForm(f));
      await navigator.clipboard.writeText(url);
      setNotice(T.shareDone);
    } catch {
      setNotice(T.copyFail);
    }
  };
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 pb-4">
      <div role="group" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {TAB_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={f.tab === id}
            className={BTN + " chip border px-3"}
            style={f.tab === id ? ACTIVE : BORDER}
            onClick={() => {
              upd({ tab: id });
              setNotice("");
            }}
          >
            {T.tabs[id] ?? id}
          </button>
        ))}
      </div>
      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{T.inputTitle}</h2>
          <button type="button" className={BTN + " btn-secondary px-3"} onClick={onExample}>
            {T.exampleBtn}
          </button>
        </div>
        {f.tab === "calc" && (
          <div className="space-y-3">
            <OperandBox id="fc-a" title={T.firstTitle} value={f.a} onChange={(x) => upd({ a: x })} />
            <div>
              <p className="mb-1 text-sm font-medium">{T.opLabel}</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {OP_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={f.op === id}
                    className={BTN + " chip border px-3"}
                    style={f.op === id ? ACTIVE : BORDER}
                    onClick={() => upd({ op: id })}
                  >
                    {T.ops[id] ?? id}
                  </button>
                ))}
              </div>
            </div>
            <OperandBox id="fc-b" title={T.secondTitle} value={f.b} onChange={(x) => upd({ b: x })} />
            <button type="button" className={BTN + " btn-ghost px-3"} onClick={onSwap}>
              {T.swapBtn}
            </button>
            <p className="text-xs opacity-80">{T.inputHint}</p>
          </div>
        )}
        {f.tab === "simplify" && (
          <div className="space-y-3">
            <OperandBox id="fc-s" title={T.oneTitle} value={f.s} onChange={(x) => upd({ s: x })} />
            <p className="text-xs opacity-80">{T.inputHint}</p>
          </div>
        )}
        {f.tab === "decimal" && (
          <div className="space-y-3">
            <div>
              <label htmlFor="fc-dec" className="mb-1 block text-sm font-medium">
                {T.decLabel}
              </label>
              <input
                id="fc-dec"
                type="text"
                inputMode="decimal"
                dir="ltr"
                className="input min-h-11 w-full text-base"
                value={f.dec}
                onChange={(e) => upd({ dec: cleanDecimalText(e.target.value) })}
              />
              <p className="mt-1 text-xs opacity-80">{T.decHint}</p>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium">{T.maxLabel}</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {DEN_LIMITS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={f.maxBottom === String(k)}
                    className={BTN + " chip border px-3"}
                    style={f.maxBottom === String(k) ? ACTIVE : BORDER}
                    onClick={() => upd({ maxBottom: String(k) })}
                  >
                    {T.maxChip(k)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <section ref={resultRef} tabIndex={-1} aria-label={T.resultTitle} className="card space-y-3 p-4 outline-none">
        <h2 className="text-base font-semibold">{T.resultTitle}</h2>
        {view.failed && (
          <div className="rounded-xl border p-3 text-sm" style={RED}>
            <p>
              <strong>{T.checkWord}</strong> {T.renderFail}
            </p>
            <button type="button" className={BTN + " btn-secondary mt-2 px-3"} onClick={() => window.location.reload()}>
              {T.refreshBtn}
            </button>
          </div>
        )}
        {isEmpty && (
          <div className="rounded-xl border p-3 text-sm" style={BORDER}>
            {T.emptyPrompt[f.tab] ?? ""}
          </div>
        )}
        {!view.failed && !isEmpty && !ok && (
          <div className="rounded-xl border p-3 text-sm" style={AMBER}>
            <strong>{T.checkWord}</strong> {problemText}
          </div>
        )}
        {ok && (
          <div className="space-y-3">
            <div className="rounded-xl border p-3" style={ACTIVE}>
              {f.tab === "calc" && f.op === "cmp" ? (
                <div>
                  <p className="text-sm">{T.cmpText(v.cmp)}</p>
                  <p className="break-words text-xl font-bold" dir="ltr">
                    {labelA} {T.cmpShort(v.cmp)} {labelB}
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm">{T.answerLabels[f.tab] ?? ""}</p>
                  <p className="break-words text-xl font-bold" dir="ltr">
                    {v.answer}
                  </p>
                </div>
              )}
            </div>
            <div>
              {v.rows.map((r) => (
                <InfoRow
                  key={r.id}
                  label={T.rowLabels[r.id] ?? r.id}
                  value={r.value}
                  note={T.noteText(r.note, v.errText)}
                  onCopy={copyText}
                />
              ))}
            </div>
          </div>
        )}
      </section>
      {ok && v.steps.length > 0 && (
        <div className="card space-y-2 p-4">
          <h2 className="text-base font-semibold">{T.workTitle}</h2>
          <ol className="list-decimal space-y-1 ps-5 text-start text-sm">
            {v.steps.map((s, i) => (
              <li key={i}>{T.stepText(s.id, s.v)}</li>
            ))}
          </ol>
        </div>
      )}
      <div className="card space-y-2 p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-start text-sm">
          {T.limits.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
        <p className="text-sm">{T.privacyNote}</p>
      </div>
      <p className="text-xs opacity-80">
        {(savedAt === "" ? T.savedNone : T.savedAt + savedAt + ".") + " " + T.savedNote}
      </p>
      <div className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2" style={BAR}>
        <p className="line-clamp-2 break-words text-sm font-semibold" dir="ltr">
          {headline}
        </p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={BTN + " btn-secondary px-3"} onClick={onExample}>
            {T.exampleBtn}
          </button>
          <button type="button" className={BTN + " btn-primary px-3"} disabled={!ok} onClick={() => copyText(summary)}>
            {T.copyResult}
          </button>
          <button type="button" className={BTN + " btn-secondary px-3"} disabled={!ok} onClick={onShare}>
            {T.shareBtn}
          </button>
          <button type="button" className={BTN + " btn-ghost px-3"} disabled={!canUndo} onClick={onUndo}>
            {T.undoBtn}
          </button>
          <button
            type="button"
            className={BTN + " btn-ghost px-3"}
            style={armed ? RED : undefined}
            onClick={onReset}
          >
            {armed ? T.resetArmed : T.resetBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
