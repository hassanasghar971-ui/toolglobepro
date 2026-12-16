"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { T } from "../../lib/resume-builder-text";
import {
  ACCENTS,
  DEFAULT_SETTINGS,
  FONTS,
  MAX_BACKUP_CHARS,
  MAX_CUSTOM_TEXT,
  MAX_ITEMS,
  MAX_LINE,
  MAX_LINKS_TEXT,
  MAX_LIST_TEXT,
  MAX_PHOTO_CHARS,
  MAX_PHOTO_FILE_MB,
  MAX_SUMMARY,
  PAPERS,
  PHOTO_MAX_SIDE,
  SHAPES,
  SIZES,
  TEMPLATES,
  UNDO_LIMIT,
  buildBodyHtml,
  buildCss,
  buildHints,
  buildHtmlDocument,
  buildModel,
  buildPlainText,
  countWords,
  emptyItem,
  emptyResume,
  fileBase,
  getList,
  hasContent,
  pageCss,
  sanitizeResume,
  sanitizeSettings,
  withList,
  type Resume,
  type ResumeItem,
} from "../../lib/resume-builder-engine";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

const SETTINGS_KEY = "tgp-resume-builder-settings";
const DATA_KEY = "tgp-resume-builder-data";

const PRINT_CSS =
  ".rb-print-root{display:none;}@media print{html,body{background:#ffffff !important;height:auto !important;overflow:visible !important;}body > *:not(.rb-print-root){display:none !important;}.rb-print-root{display:block !important;}}";

/* ---------- small helpers ---------- */

function nowHm(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    reader.onabort = () => resolve("");
    try {
      reader.readAsDataURL(file);
    } catch {
      resolve("");
    }
  });
}

function readAsText(file: File): Promise<string> {
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    reader.onabort = () => resolve("");
    try {
      reader.readAsText(file);
    } catch {
      resolve("");
    }
  });
}

async function readDataUrlWithRetry(file: File): Promise<string> {
  const delays = [0, 300, 900];
  for (let i = 0; i < delays.length; i += 1) {
    const d = delays[i] ?? 0;
    if (d > 0) await wait(d);
    const out = await readAsDataUrl(file);
    if (out !== "") return out;
  }
  return "";
}

async function readTextWithRetry(file: File): Promise<string> {
  const delays = [0, 300, 900];
  for (let i = 0; i < delays.length; i += 1) {
    const d = delays[i] ?? 0;
    if (d > 0) await wait(d);
    try {
      if (typeof file.text === "function") {
        const t = await file.text();
        if (t !== "") return t;
      }
    } catch {
      /* fall through to FileReader */
    }
    const viaReader = await readAsText(file);
    if (viaReader !== "") return viaReader;
  }
  return "";
}

function shrinkPhoto(dataUrl: string): Promise<string> {
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (w <= 0 || h <= 0) {
          resolve("");
          return;
        }
        const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve("");
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      } catch {
        resolve("");
      }
    };
    img.onerror = () => resolve("");
    img.src = dataUrl;
  });
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function hintText(code: string, n: number): string {
  const table = T.hints as Record<string, (n: number) => string>;
  const fn = table[code];
  return fn ? fn(n) : code;
}

/* ---------- small components (defined outside so inputs keep focus) ---------- */

interface FieldProps {
  id: string;
  label: string;
  value: string;
  max: number;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  dir?: string;
  autoComplete?: string;
  disabled?: boolean;
}

function Field(p: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={p.id} className="text-sm font-medium">
        {p.label}
      </label>
      <input
        id={p.id}
        className="input min-h-11"
        type={p.type ?? "text"}
        dir={p.dir ?? "auto"}
        autoComplete={p.autoComplete ?? "off"}
        disabled={p.disabled === true}
        maxLength={p.max}
        placeholder={p.placeholder ?? ""}
        value={p.value}
        onChange={(e) => p.onChange(e.target.value)}
      />
    </div>
  );
}

interface AreaProps {
  id: string;
  label: string;
  value: string;
  max: number;
  rows: number;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
}

function Area(p: AreaProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={p.id} className="text-sm font-medium">
        {p.label}
      </label>
      <textarea
        id={p.id}
        className="input min-h-24"
        dir="auto"
        rows={p.rows}
        maxLength={p.max}
        placeholder={p.placeholder ?? ""}
        value={p.value}
        onChange={(e) => p.onChange(e.target.value)}
      />
      <div className="flex justify-between gap-2 text-xs opacity-70">
        <span>{p.hint ?? ""}</span>
        <span aria-hidden="true">{T.counter(p.value.length, p.max)}</span>
      </div>
    </div>
  );
}

interface ChipRowProps {
  label: string;
  keys: string[];
  value: string;
  names: Record<string, string>;
  onPick: (k: string) => void;
}

function ChipRow(p: ChipRowProps) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium">{p.label}</span>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={p.label}>
        {p.keys.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={p.value === k}
            className={"chip " + BTN}
            style={p.value === k ? ACTIVE : BORDER}
            onClick={() => p.onPick(k)}
          >
            {p.names[k] ?? k}
          </button>
        ))}
      </div>
    </div>
  );
}

interface SecText {
  heading: string;
  intro: string;
  addLabel: string;
  empty: string;
  itemLabel: (n: number) => string;
  titleLabel: string;
  titlePh: string;
  orgLabel: string;
  orgPh: string;
  placeLabel: string;
  placePh: string;
  startLabel: string;
  startPh: string;
  endLabel: string;
  endPh: string;
  currentLabel: string;
  bulletsLabel: string;
  bulletsPh: string;
}

interface ItemsCardProps {
  listKey: string;
  items: ResumeItem[];
  sec: SecText;
  onChange: (listKey: string, id: string, patch: Partial<ResumeItem>) => void;
  onAdd: (listKey: string) => void;
  onMove: (listKey: string, id: string, dir: number) => void;
  onRemove: (listKey: string, id: string) => void;
}

function ItemsCard(props: ItemsCardProps) {
  const { listKey, items, sec, onChange, onAdd, onMove, onRemove } = props;
  return (
    <div className="card flex flex-col gap-3 p-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">{sec.heading}</h2>
        <p className="text-sm opacity-80">{sec.intro}</p>
      </div>
      {items.length === 0 ? <p className="text-sm opacity-80">{sec.empty}</p> : null}
      {items.map((it, i) => {
        const base = "rb-" + listKey + "-" + it.id;
        return (
          <div key={it.id} className="flex flex-col gap-3 rounded-lg border p-3" style={BORDER}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{sec.itemLabel(i + 1)}</h3>
              <div className="flex gap-2 overflow-x-auto">
                <button
                  type="button"
                  className={"btn-ghost " + BTN}
                  disabled={i === 0}
                  aria-label={T.itemButtons.upAria}
                  onClick={() => onMove(listKey, it.id, -1)}
                >
                  {T.itemButtons.up}
                </button>
                <button
                  type="button"
                  className={"btn-ghost " + BTN}
                  disabled={i === items.length - 1}
                  aria-label={T.itemButtons.downAria}
                  onClick={() => onMove(listKey, it.id, 1)}
                >
                  {T.itemButtons.down}
                </button>
                <button
                  type="button"
                  className={"btn-ghost " + BTN}
                  aria-label={T.itemButtons.removeAria}
                  onClick={() => onRemove(listKey, it.id)}
                >
                  {T.itemButtons.remove}
                </button>
              </div>
            </div>
            <Field id={base + "-title"} label={sec.titleLabel} placeholder={sec.titlePh} max={MAX_LINE} value={it.title} onChange={(v) => onChange(listKey, it.id, { title: v })} />
            <Field id={base + "-org"} label={sec.orgLabel} placeholder={sec.orgPh} max={MAX_LINE} value={it.org} onChange={(v) => onChange(listKey, it.id, { org: v })} />
            <Field id={base + "-place"} label={sec.placeLabel} placeholder={sec.placePh} max={MAX_LINE} value={it.place} onChange={(v) => onChange(listKey, it.id, { place: v })} />
            <div className="grid grid-cols-2 gap-3">
              <Field id={base + "-start"} label={sec.startLabel} placeholder={sec.startPh} max={40} value={it.start} onChange={(v) => onChange(listKey, it.id, { start: v })} />
              <Field id={base + "-end"} label={sec.endLabel} placeholder={sec.endPh} max={40} disabled={it.current} value={it.end} onChange={(v) => onChange(listKey, it.id, { end: v })} />
            </div>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={it.current}
                onChange={(e) => onChange(listKey, it.id, { current: e.target.checked })}
              />
              <span>{sec.currentLabel}</span>
            </label>
            <Area id={base + "-bullets"} label={sec.bulletsLabel} placeholder={sec.bulletsPh} rows={5} max={3000} value={it.bullets} onChange={(v) => onChange(listKey, it.id, { bullets: v })} />
          </div>
        );
      })}
      <button type="button" className={"btn-secondary " + BTN} disabled={items.length >= MAX_ITEMS} onClick={() => onAdd(listKey)}>
        {sec.addLabel}
      </button>
    </div>
  );
}

/* ---------- main component ---------- */

export default function ResumeBuilderTool() {
  const [resume, setResume] = useState(emptyResume());
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [tab, setTab] = useState("basics");
  const [loaded, setLoaded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorText, setErrorText] = useState("");
  const [showRefresh, setShowRefresh] = useState(false);
  const [armed, setArmed] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [focusTick, setFocusTick] = useState(0);

  const idRef = useRef(1000);
  const undoRef = useRef([] as Resume[]);
  const previewRef = useRef(null as unknown as HTMLDivElement);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const titleRef = useRef("");

  /* mount flag, share support, cleanup */
  useEffect(() => {
    setMounted(true);
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      if (titleRef.current !== "") document.title = titleRef.current;
    };
  }, []);

  /* load saved settings and resume */
  useEffect(() => {
    try {
      let s = DEFAULT_SETTINGS;
      const rawS = window.localStorage.getItem(SETTINGS_KEY);
      if (rawS) s = sanitizeSettings(JSON.parse(rawS));
      setSettings(s);
      if (s.remember) {
        const rawD = window.localStorage.getItem(DATA_KEY);
        if (rawD) {
          const r = sanitizeResume(JSON.parse(rawD));
          setResume(r);
          setSavedAt(nowHm());
        }
      }
    } catch {
      /* ignore broken saved data */
    }
    setLoaded(true);
    return undefined;
  }, []);

  /* save (debounced) */
  useEffect(() => {
    if (!loaded) return undefined;
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        if (settings.remember) {
          window.localStorage.setItem(DATA_KEY, JSON.stringify(resume));
          setSavedAt(nowHm());
        } else {
          window.localStorage.removeItem(DATA_KEY);
          setSavedAt("");
        }
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [resume, settings, loaded]);

  /* scroll and focus the preview after a major action */
  useEffect(() => {
    if (focusTick === 0) return undefined;
    const el = previewRef.current;
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }
    return undefined;
  }, [focusTick]);

  /* derived document */
  const model = useMemo(() => buildModel(resume, settings, T.docLabels), [resume, settings]);
  const text = useMemo(() => buildPlainText(model), [model]);
  const words = useMemo(() => countWords(text), [text]);
  const bodyHtml = useMemo(() => buildBodyHtml(model, false), [model]);
  const hints = useMemo(() => buildHints(resume, model, words), [resume, model, words]);
  const cssText = useMemo(() => pageCss(settings.paper) + buildCss(settings, ".rb-doc") + PRINT_CSS, [settings]);
  const hasDoc = hasContent(model);

  const saveStatus = !settings.remember
    ? T.design.notSaving
    : saveFailed
      ? T.design.saveFailed
      : savedAt !== ""
        ? T.design.savedAt(savedAt)
        : T.design.notSavedYet;

  /* notices */
  const say = (msg: string) => {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 7000);
  };
  const clearError = () => {
    setErrorText("");
    setShowRefresh(false);
  };
  const fail = (msg: string) => {
    setErrorText(msg);
    say(T.errorPrefix + msg);
  };

  /* undo */
  const pushUndo = () => {
    const st = undoRef.current;
    st.push(resume);
    if (st.length > UNDO_LIMIT) st.shift();
    setUndoCount(st.length);
  };
  const undo = () => {
    const prev = undoRef.current.pop();
    setUndoCount(undoRef.current.length);
    if (!prev) {
      say(T.nothingToUndo);
      return;
    }
    setResume(prev);
    say(T.undone);
  };

  /* editing helpers */
  const setR = (patch: Partial<Resume>) => setResume((r) => ({ ...r, ...patch }));
  const setOpt = (patch: Partial<typeof settings>) => setSettings((s) => ({ ...s, ...patch }));

  const changeItem = (key: string, id: string, patch: Partial<ResumeItem>) => {
    setResume((r) => withList(r, key, getList(r, key).map((x) => (x.id === id ? { ...x, ...patch } : x))));
  };
  const addItem = (key: string) => {
    const list = getList(resume, key);
    if (list.length >= MAX_ITEMS) {
      say(T.maxItems(MAX_ITEMS));
      return;
    }
    idRef.current += 1;
    setResume(withList(resume, key, [...list, emptyItem("n" + idRef.current)]));
  };
  const moveItem = (key: string, id: string, dir: number) => {
    setResume((r) => {
      const list = getList(r, key).slice();
      const i = list.findIndex((x) => x.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return r;
      const a = list[i];
      const b = list[j];
      if (!a || !b) return r;
      list[i] = b;
      list[j] = a;
      return withList(r, key, list);
    });
  };
  const removeItem = (key: string, id: string) => {
    pushUndo();
    setResume((r) => withList(r, key, getList(r, key).filter((x) => x.id !== id)));
    say(T.itemRemoved);
  };

  /* example and reset */
  const loadExample = () => {
    pushUndo();
    setResume(sanitizeResume(T.example));
    clearError();
    setTab("preview");
    setFocusTick((n) => n + 1);
    say(T.exampleLoaded);
  };
  const resetAll = () => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      say(T.resetArmedNotice);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    setResume(emptyResume());
    clearError();
    say(T.resetDone);
  };

  /* output actions */
  const printNow = () => {
    if (!hasDoc) {
      say(T.nothingToPrint);
      return;
    }
    clearError();
    try {
      if (titleRef.current === "") titleRef.current = document.title;
      document.title = fileBase(resume);
      const restore = () => {
        if (titleRef.current !== "") {
          document.title = titleRef.current;
          titleRef.current = "";
        }
      };
      window.addEventListener("afterprint", restore, { once: true });
      window.setTimeout(() => {
        try {
          window.print();
        } catch {
          restore();
          fail(T.printFailed);
        }
      }, 60);
      say(T.printOpening);
    } catch {
      fail(T.printFailed);
    }
  };
  const downloadTxt = () => {
    if (!hasDoc) {
      say(T.nothingToPrint);
      return;
    }
    try {
      const name = fileBase(resume) + ".txt";
      downloadBlob(new Blob(["\uFEFF" + text], { type: "text/plain;charset=utf-8" }), name);
      clearError();
      say(T.downloaded(name));
    } catch {
      fail(T.downloadFailed);
    }
  };
  const downloadHtml = () => {
    if (!hasDoc) {
      say(T.nothingToPrint);
      return;
    }
    try {
      const name = fileBase(resume) + ".html";
      const html = buildHtmlDocument(model, settings, T.htmlTitle(model.name), T.htmlLang);
      downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), name);
      clearError();
      say(T.downloaded(name));
    } catch {
      fail(T.downloadFailed);
    }
  };
  const copyText = async () => {
    if (!hasDoc) {
      say(T.nothingToPrint);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      clearError();
      say(T.copied);
    } catch {
      fail(T.copyFailed);
    }
  };
  const shareText = async () => {
    if (!hasDoc) {
      say(T.nothingToPrint);
      return;
    }
    try {
      await navigator.share({ title: T.htmlTitle(model.name), text });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      fail(T.shareFailed);
    }
  };

  /* backup and restore */
  const saveBackup = () => {
    try {
      const payload = { app: "toolglobe-resume", version: 1, savedAt: new Date().toISOString(), settings, resume };
      downloadBlob(new Blob([JSON.stringify(payload)], { type: "application/json" }), "resume-backup.json");
      clearError();
      say(T.backupSaved);
    } catch {
      fail(T.downloadFailed);
    }
  };
  const onBackupPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files ? e.target.files[0] : undefined;
    if (!f) return;
    setBusy(true);
    clearError();
    try {
      if (f.size > MAX_BACKUP_CHARS * 2) {
        fail(T.backupTooBig);
        return;
      }
      const raw = await readTextWithRetry(f);
      if (raw === "") {
        setShowRefresh(true);
        fail(T.readFailed);
        return;
      }
      if (raw.length > MAX_BACKUP_CHARS) {
        fail(T.backupTooBig);
        return;
      }
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        fail(T.backupInvalid);
        return;
      }
      const o = (parsed !== null && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
      if (o.app !== "toolglobe-resume") {
        fail(T.backupWrong);
        return;
      }
      pushUndo();
      setResume(sanitizeResume(o.resume));
      setSettings(sanitizeSettings(o.settings));
      setTab("preview");
      setFocusTick((n) => n + 1);
      say(T.backupRestored);
    } finally {
      setBusy(false);
      setFileKey((k) => k + 1);
    }
  };

  /* photo */
  const onPhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files ? e.target.files[0] : undefined;
    if (!f) return;
    setBusy(true);
    clearError();
    try {
      if (f.type !== "" && !f.type.startsWith("image/")) {
        fail(T.photo.notImage);
        return;
      }
      if (f.size > MAX_PHOTO_FILE_MB * 1048576) {
        fail(T.photo.tooBig(MAX_PHOTO_FILE_MB));
        return;
      }
      const raw = await readDataUrlWithRetry(f);
      if (raw === "") {
        setShowRefresh(true);
        fail(T.readFailed);
        return;
      }
      const small = await shrinkPhoto(raw);
      if (small === "") {
        fail(T.photo.decodeFailed);
        return;
      }
      if (small.length > MAX_PHOTO_CHARS) {
        fail(T.photo.stillBig);
        return;
      }
      pushUndo();
      setResume((r) => ({ ...r, photo: small }));
      setSettings((s) => ({ ...s, showPhoto: true }));
      say(T.photo.added);
    } finally {
      setBusy(false);
      setFileKey((k) => k + 1);
    }
  };
  const removePhoto = () => {
    pushUndo();
    setR({ photo: "" });
    say(T.photo.removed);
  };

  const printPortal = mounted
    ? createPortal(
        <div className="rb-print-root" aria-hidden="true">
          <div className="rb-doc" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
        </div>,
        document.body,
      )
    : null;

  return (
    <div className="flex flex-col gap-4">
      <style dangerouslySetInnerHTML={{ __html: cssText }} />

      {saveFailed ? (
        <div role="alert" className="flex flex-col gap-2 rounded-lg border p-3 text-sm" style={RED}>
          <p>{T.saveBanner}</p>
          <button type="button" className={"btn-secondary " + BTN} onClick={saveBackup}>
            {T.preview.btnBackup}
          </button>
        </div>
      ) : null}

      <div role="tablist" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {T.tabList.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={"rb-tab-" + t.key}
            aria-selected={tab === t.key}
            aria-controls={"rb-panel-" + t.key}
            className={"chip " + BTN}
            style={tab === t.key ? ACTIVE : BORDER}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {errorText !== "" ? (
        <div role="alert" className="flex flex-col gap-2 rounded-lg border p-3 text-sm" style={RED}>
          <p>{T.errorPrefix + errorText}</p>
          {showRefresh ? (
            <button type="button" className={"btn-secondary " + BTN} onClick={() => window.location.reload()}>
              {T.refresh}
            </button>
          ) : null}
        </div>
      ) : null}

      {/* BASICS */}
      <div id="rb-panel-basics" role="tabpanel" aria-labelledby="rb-tab-basics" className={tab === "basics" ? "flex flex-col gap-4" : "hidden"}>
        <div className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.basics.heading}</h2>
            <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
          </div>
          <Field id="rb-name" label={T.basics.name} placeholder={T.basics.namePh} autoComplete="name" max={MAX_LINE} value={resume.name} onChange={(v) => setR({ name: v })} />
          <Field id="rb-title" label={T.basics.title} placeholder={T.basics.titlePh} max={MAX_LINE} value={resume.title} onChange={(v) => setR({ title: v })} />
          <Field id="rb-email" label={T.basics.email} placeholder={T.basics.emailPh} type="email" dir="ltr" autoComplete="email" max={MAX_LINE} value={resume.email} onChange={(v) => setR({ email: v })} />
          <Field id="rb-phone" label={T.basics.phone} placeholder={T.basics.phonePh} type="tel" dir="ltr" autoComplete="tel" max={40} value={resume.phone} onChange={(v) => setR({ phone: v })} />
          <Field id="rb-location" label={T.basics.location} placeholder={T.basics.locationPh} max={MAX_LINE} value={resume.location} onChange={(v) => setR({ location: v })} />
          <Area id="rb-links" label={T.basics.links} hint={T.basics.linksHint} placeholder={T.basics.linksPh} rows={3} max={MAX_LINKS_TEXT} value={resume.links} onChange={(v) => setR({ links: v })} />
          <Area id="rb-summary" label={T.basics.summary} hint={T.basics.summaryHint} placeholder={T.basics.summaryPh} rows={5} max={MAX_SUMMARY} value={resume.summary} onChange={(v) => setR({ summary: v })} />
        </div>

        <div className="card flex flex-col gap-3 p-4">
          <h2 className="text-base font-semibold">{T.photo.heading}</h2>
          <p className="text-sm opacity-80">{T.photo.intro}</p>
          {resume.photo !== "" ? (
            <div className="flex items-center gap-3">
              <img src={resume.photo} alt={T.photo.alt} className="h-20 w-16 rounded object-cover" />
              <button type="button" className={"btn-ghost " + BTN} onClick={removePhoto}>
                {T.photo.remove}
              </button>
            </div>
          ) : (
            <p className="text-sm opacity-80">{T.photo.none}</p>
          )}
          <div className="flex gap-2 overflow-x-auto pb-1">
            <label className={"btn-secondary cursor-pointer focus-within:ring-2 " + BTN}>
              {T.photo.choose}
              <input key={"pc" + fileKey} type="file" accept="image/*" className="sr-only" disabled={busy} onChange={onPhotoPick} />
            </label>
            <label className={"btn-secondary cursor-pointer focus-within:ring-2 " + BTN}>
              {T.photo.take}
              <input key={"pt" + fileKey} type="file" accept="image/*" capture="user" className="sr-only" disabled={busy} onChange={onPhotoPick} />
            </label>
          </div>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" className="h-5 w-5" checked={settings.showPhoto} onChange={(e) => setOpt({ showPhoto: e.target.checked })} />
            <span>{T.photo.show}</span>
          </label>
          <ChipRow label={T.photo.shape} keys={SHAPES} value={settings.photoShape} names={T.photo.shapeNames} onPick={(k) => setOpt({ photoShape: k })} />
        </div>
      </div>

      {/* EXPERIENCE */}
      <div id="rb-panel-experience" role="tabpanel" aria-labelledby="rb-tab-experience" className={tab === "experience" ? "flex flex-col gap-4" : "hidden"}>
        <ItemsCard listKey="experience" items={resume.experience} sec={T.experience} onChange={changeItem} onAdd={addItem} onMove={moveItem} onRemove={removeItem} />
      </div>

      {/* EDUCATION */}
      <div id="rb-panel-education" role="tabpanel" aria-labelledby="rb-tab-education" className={tab === "education" ? "flex flex-col gap-4" : "hidden"}>
        <ItemsCard listKey="education" items={resume.education} sec={T.education} onChange={changeItem} onAdd={addItem} onMove={moveItem} onRemove={removeItem} />
      </div>

      {/* MORE */}
      <div id="rb-panel-more" role="tabpanel" aria-labelledby="rb-tab-more" className={tab === "more" ? "flex flex-col gap-4" : "hidden"}>
        <ItemsCard listKey="projects" items={resume.projects} sec={T.projects} onChange={changeItem} onAdd={addItem} onMove={moveItem} onRemove={removeItem} />
        <div className="card flex flex-col gap-3 p-4">
          <h2 className="text-base font-semibold">{T.more.skillsHeading}</h2>
          <Area id="rb-skills" label={T.more.skills} placeholder={T.more.skillsPh} rows={3} max={MAX_LIST_TEXT} value={resume.skills} onChange={(v) => setR({ skills: v })} />
          <Area id="rb-certs" label={T.more.certs} placeholder={T.more.certsPh} rows={3} max={MAX_LIST_TEXT} value={resume.certifications} onChange={(v) => setR({ certifications: v })} />
          <Area id="rb-langs" label={T.more.languages} placeholder={T.more.languagesPh} rows={2} max={MAX_LIST_TEXT} value={resume.languages} onChange={(v) => setR({ languages: v })} />
        </div>
        <div className="card flex flex-col gap-3 p-4">
          <h2 className="text-base font-semibold">{T.more.customHeading}</h2>
          <Field id="rb-custom-title" label={T.more.customTitle} placeholder={T.more.customTitlePh} max={60} value={resume.customTitle} onChange={(v) => setR({ customTitle: v })} />
          <Area id="rb-custom-text" label={T.more.customText} placeholder={T.more.customTextPh} rows={4} max={MAX_CUSTOM_TEXT} value={resume.customText} onChange={(v) => setR({ customText: v })} />
        </div>
      </div>

      {/* DESIGN */}
      <div id="rb-panel-design" role="tabpanel" aria-labelledby="rb-tab-design" className={tab === "design" ? "flex flex-col gap-4" : "hidden"}>
        <div className="card flex flex-col gap-4 p-4">
          <h2 className="text-base font-semibold">{T.design.heading}</h2>
          <ChipRow label={T.design.template} keys={TEMPLATES} value={settings.template} names={T.design.templateNames} onPick={(k) => setOpt({ template: k })} />
          <p className="text-sm opacity-80">{T.design.templateHints[settings.template] ?? ""}</p>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium">{T.design.accent}</span>
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.design.accent}>
              {ACCENTS.map((a) => (
                <button
                  key={a.key}
                  type="button"
                  aria-pressed={settings.accent === a.key}
                  className={"chip " + BTN}
                  style={settings.accent === a.key ? ACTIVE : BORDER}
                  onClick={() => setOpt({ accent: a.key })}
                >
                  <span aria-hidden="true" className="inline-block h-4 w-4 rounded-full border" style={{ background: a.hex, borderColor: "rgba(128,128,128,0.5)" }} />
                  {T.design.accentNames[a.key] ?? a.key}
                </button>
              ))}
            </div>
            <span className="text-xs opacity-70">{T.design.accentNote}</span>
          </div>
          <ChipRow label={T.design.font} keys={FONTS} value={settings.font} names={T.design.fontNames} onPick={(k) => setOpt({ font: k })} />
          <ChipRow label={T.design.size} keys={SIZES} value={settings.size} names={T.design.sizeNames} onPick={(k) => setOpt({ size: k })} />
          <ChipRow label={T.design.paper} keys={PAPERS} value={settings.paper} names={T.design.paperNames} onPick={(k) => setOpt({ paper: k })} />
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" className="h-5 w-5" checked={settings.educationFirst} onChange={(e) => setOpt({ educationFirst: e.target.checked })} />
            <span>{T.design.educationFirst}</span>
          </label>
          <div className="flex flex-col gap-1">
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" className="h-5 w-5" checked={settings.remember} onChange={(e) => setOpt({ remember: e.target.checked })} />
              <span>{T.design.remember}</span>
            </label>
            <span className="text-xs opacity-70">{T.design.rememberHint}</span>
            <span className="text-sm" role="status">
              {saveStatus}
            </span>
          </div>
        </div>
      </div>

      {/* PREVIEW */}
      <div id="rb-panel-preview" role="tabpanel" aria-labelledby="rb-tab-preview" className={tab === "preview" ? "flex flex-col gap-4" : "hidden"}>
        <div className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.preview.heading}</h2>
            <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
          </div>
          <p className="text-sm opacity-80">{T.preview.note}</p>
          <div
            ref={previewRef}
            tabIndex={-1}
            role="region"
            aria-label={T.preview.regionLabel}
            className="min-w-0 rounded-lg border bg-white p-4 text-black outline-none focus:ring-2"
            style={BORDER}
          >
            {tab === "preview" ? (
              hasDoc ? <div className="rb-doc" dangerouslySetInnerHTML={{ __html: bodyHtml }} /> : <p className="text-sm">{T.preview.empty}</p>
            ) : null}
          </div>
        </div>

        {hasDoc ? (
          <div className="card flex flex-col gap-2 p-4">
            <h2 className="text-base font-semibold">{T.preview.checksHeading}</h2>
            {hints.length === 0 ? (
              <p className="text-sm opacity-80">{T.preview.noHints}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {hints.map((h) => (
                  <li key={h.code} className="rounded-lg border p-2 text-sm" style={h.level === "warn" ? AMBER : BORDER}>
                    {(h.level === "warn" ? T.preview.levelWarn : T.preview.levelInfo) + hintText(h.code, h.n)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}

        <div className="card flex flex-col gap-3 p-4">
          <h2 className="text-base font-semibold">{T.preview.saveHeading}</h2>
          <ol className="list-decimal ps-5 text-sm">
            {T.preview.printTip.map((s) => (
              <li key={s} className="text-start">
                {s}
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={"btn-primary " + BTN} onClick={printNow}>
              {T.preview.btnPrint}
            </button>
            <button type="button" className={"btn-secondary " + BTN} onClick={downloadTxt}>
              {T.preview.btnTxt}
            </button>
            <button type="button" className={"btn-secondary " + BTN} onClick={downloadHtml}>
              {T.preview.btnHtml}
            </button>
            <button type="button" className={"btn-secondary " + BTN} onClick={copyText}>
              {T.preview.btnCopy}
            </button>
            {canShare ? (
              <button type="button" className={"btn-secondary " + BTN} onClick={shareText}>
                {T.preview.btnShare}
              </button>
            ) : null}
          </div>
          <p className="text-sm opacity-80">{T.preview.backupNote}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={"btn-secondary " + BTN} onClick={saveBackup}>
              {T.preview.btnBackup}
            </button>
            <label className={"btn-secondary cursor-pointer focus-within:ring-2 " + BTN}>
              {T.preview.btnRestore}
              <input key={"bk" + fileKey} type="file" accept=".json,application/json" className="sr-only" disabled={busy} onChange={onBackupPick} />
            </label>
          </div>
          <p className="text-sm" role="status">
            {saveStatus}
          </p>
        </div>
      </div>

      {/* LIMITS AND PRIVACY (always visible) */}
      <div className="card flex flex-col gap-2 p-4">
        <h2 className="text-base font-semibold">{T.limits.heading}</h2>
        <ul className="list-disc ps-5 text-sm">
          {T.limits.items.map((s) => (
            <li key={s} className="text-start">
              {s}
            </li>
          ))}
        </ul>
        <p className="text-sm opacity-80">{T.privacy}</p>
      </div>

      {/* STICKY BAR */}
      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)", borderColor: "rgba(128,128,128,0.35)" }}
      >
        <p className="text-sm font-medium">{T.bar.headline(words, saveStatus)}</p>
        <p className="min-h-5 text-sm" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-primary " + BTN} onClick={printNow}>
            {T.bar.print}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={downloadTxt}>
            {T.bar.txt}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={undoCount === 0} onClick={undo}>
            {T.bar.undo}
          </button>
          <button type="button" className={"btn-ghost " + BTN} style={armed ? AMBER : BORDER} onClick={resetAll}>
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>

      {printPortal}
    </div>
  );
}
