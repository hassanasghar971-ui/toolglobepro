"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BACKGROUNDS,
  DEFAULT_OPTIONS,
  EXAMPLES,
  FORMATS,
  MAX_FILES,
  MAX_FILE_BYTES,
  MAX_PASTE_CHARS,
  SCALE_LIST,
  SIZE_MODES,
  WIDTH_PRESETS,
  blobToDataUrl,
  buildReportCsv,
  buildZip,
  clampInt,
  computeSize,
  formatBytes,
  formatOf,
  isSvgFile,
  makeOutputName,
  parseSvg,
  rasterize,
  sanitizeOptions,
  uniqueName,
  validHex,
} from "../../lib/svg-convert-engine";
import type { ConvertOptions, ReportRow, SvgInfo, ZipEntry } from "../../lib/svg-convert-engine";

const SETTINGS_KEY = "tgp-svg-converter-settings";

const ICON_UPLOAD = "M12 16V4m0 0l-4 4m4-4l4 4M4 20h16";
const ICON_DOWNLOAD = "M12 4v12m0 0l-4-4m4 4l4-4M4 20h16";
const ICON_COPY = "M9 9h10v10H9zM5 15H4V5h10v1";
const ICON_TRASH = "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3";
const ICON_RESET = "M4 12a8 8 0 1 1 3 6.2M4 20v-5h5";
const ICON_PASTE = "M9 4h6v3H9zM7 6H5v14h14V6h-2";
const ICON_SHARE = "M12 3v12m0-12l-4 4m4-4l4 4M5 13v7h14v-7";
const ICON_LIST = "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_FILE = "M7 3h8l4 4v14H7zM15 3v4h4";

const btn =
  "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary =
  "btn-primary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const checker = {
  backgroundImage:
    "linear-gradient(45deg, rgba(128,128,128,0.25) 25%, transparent 25%, transparent 75%, rgba(128,128,128,0.25) 75%), linear-gradient(45deg, rgba(128,128,128,0.25) 25%, transparent 25%, transparent 75%, rgba(128,128,128,0.25) 75%)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0, 8px 8px",
};

interface Item {
  id: number;
  name: string;
  size: number;
  info: SvgInfo;
}

interface Output {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  bytes: number;
  mime: string;
}

function Svg(props: { d: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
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

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 20000);
}

function stamp(): string {
  return new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
}

function revokeUrl(u: string) {
  URL.revokeObjectURL(u);
}

function fmtNum(n: number): string {
  return String(Math.round(n * 100) / 100);
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="card" style={{ padding: 12 }}>
      <p className="text-xs opacity-70">{props.label}</p>
      <p className="text-lg font-semibold">{props.value}</p>
    </div>
  );
}

function NumberField(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (n: number) => void;
}) {
  const [text, setText] = useState(String(props.value));
  useEffect(() => {
    setText(String(props.value));
    return undefined;
  }, [props.value]);
  return (
    <label className="block text-sm">
      <span className="mb-1 block opacity-80">{props.label}</span>
      <input
        className="input"
        inputMode="numeric"
        value={text}
        onChange={(e) => {
          const t = e.target.value.replace(/[^0-9]/g, "");
          setText(t);
          const n = parseInt(t, 10);
          if (Number.isFinite(n) && n >= props.min && n <= props.max) props.onCommit(n);
        }}
        onBlur={() => {
          const n = parseInt(text, 10);
          const v = Number.isFinite(n) ? clampInt(n, props.min, props.max) : props.min;
          props.onCommit(v);
          setText(String(v));
        }}
      />
    </label>
  );
}

export default function SvgConverterTool() {
  const [items, setItems] = useState<Item[]>([]);
  const [opts, setOpts] = useState<ConvertOptions>(DEFAULT_OPTIONS);
  const [outputs, setOutputs] = useState<Record<number, Output>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [canCopyImg, setCanCopyImg] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);
  const idRef = useRef(1);
  const pasteCount = useRef(1);
  const genRef = useRef(0);
  const urlsRef = useRef<string[]>([]);
  const itemsRef = useRef<Item[]>([]);
  const noticeTimer = useRef(0);
  itemsRef.current = items;

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3500);
  }

  function setOpt(patch: Partial<ConvertOptions>) {
    setOpts((p) => ({ ...p, ...patch }));
  }

  useEffect(() => {
    setCanShare(typeof navigator.share === "function" && typeof navigator.canShare === "function");
    setCanCopyImg(
      typeof ClipboardItem !== "undefined" &&
        typeof navigator.clipboard !== "undefined" &&
        typeof navigator.clipboard.write === "function"
    );
    return undefined;
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ConvertOptions>;
        const merged: ConvertOptions = { ...DEFAULT_OPTIONS, ...parsed };
        setOpts(sanitizeOptions(merged));
      }
    } catch {
      setOpts(DEFAULT_OPTIONS);
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(opts));
    } catch {
      return undefined;
    }
    return undefined;
  }, [opts, loaded]);

  useEffect(() => {
    return () => {
      genRef.current += 1;
      urlsRef.current.forEach(revokeUrl);
      urlsRef.current = [];
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  useEffect(() => {
    const gen = genRef.current + 1;
    genRef.current = gen;
    if (items.length === 0) {
      setOutputs({});
      setErrors({});
      setBusy(false);
      urlsRef.current.forEach(revokeUrl);
      urlsRef.current = [];
      return undefined;
    }
    setBusy(true);
    const timer = window.setTimeout(() => {
      const run = async () => {
        const nextOut: Record<number, Output> = {};
        const nextErr: Record<number, string> = {};
        const created: string[] = [];
        for (const it of items) {
          if (genRef.current !== gen) {
            created.forEach(revokeUrl);
            return;
          }
          if (!it.info.ok) {
            nextErr[it.id] = it.info.error;
            continue;
          }
          try {
            const r = await rasterize(it.info, opts);
            const url = URL.createObjectURL(r.blob);
            created.push(url);
            nextOut[it.id] = {
              blob: r.blob,
              url,
              width: r.width,
              height: r.height,
              bytes: r.blob.size,
              mime: r.mime,
            };
          } catch (e) {
            nextErr[it.id] = e instanceof Error ? e.message : "Conversion failed.";
          }
        }
        if (genRef.current !== gen) {
          created.forEach(revokeUrl);
          return;
        }
        urlsRef.current.forEach(revokeUrl);
        urlsRef.current = created;
        setOutputs(nextOut);
        setErrors(nextErr);
        setBusy(false);
      };
      void run();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [items, opts]);

  const names = useMemo(() => {
    const used: string[] = [];
    const map: Record<number, string> = {};
    for (const it of items) {
      const unique = uniqueName(makeOutputName(it.name, opts), used);
      used.push(unique.toLowerCase());
      map[it.id] = unique;
    }
    return map;
  }, [items, opts]);

  async function addFiles(list: File[]) {
    if (list.length === 0) return;
    const room = MAX_FILES - itemsRef.current.length;
    if (room <= 0) {
      flash("You can add up to " + MAX_FILES + " files at a time.", true);
      return;
    }
    const added: Item[] = [];
    const skipped: string[] = [];
    for (const file of list) {
      if (added.length >= room) {
        skipped.push(file.name + " (file limit reached)");
        continue;
      }
      if (!isSvgFile(file.name, file.type)) {
        skipped.push(file.name + " (not an SVG)");
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        skipped.push(file.name + " (over " + formatBytes(MAX_FILE_BYTES) + ")");
        continue;
      }
      try {
        const text = await file.text();
        const id = idRef.current;
        idRef.current += 1;
        added.push({ id, name: file.name, size: file.size, info: parseSvg(text) });
      } catch {
        skipped.push(file.name + " (could not be read)");
      }
    }
    if (added.length > 0) {
      setItems((prev) => prev.concat(added));
    }
    if (skipped.length > 0) {
      flash(
        "Added " + added.length + ". Skipped: " + skipped.slice(0, 2).join(", ") +
          (skipped.length > 2 ? " and " + (skipped.length - 2) + " more" : ""),
        added.length === 0
      );
    } else {
      flash("Added " + added.length + (added.length === 1 ? " file." : " files."));
    }
  }

  function addPasted() {
    const text = pasteText;
    if (text.trim() === "") {
      flash("Paste some SVG code first.", true);
      return;
    }
    if (text.length > MAX_PASTE_CHARS) {
      flash("That code is too long to paste. Save it as an .svg file and add the file.", true);
      return;
    }
    if (itemsRef.current.length >= MAX_FILES) {
      flash("You can add up to " + MAX_FILES + " files at a time.", true);
      return;
    }
    const info = parseSvg(text);
    const id = idRef.current;
    idRef.current += 1;
    const name = "pasted-" + pasteCount.current + ".svg";
    pasteCount.current += 1;
    const size = new Blob([text]).size;
    setItems((prev) => prev.concat([{ id, name, size, info }]));
    if (info.ok) {
      setPasteText("");
      flash("SVG added.");
    } else {
      flash(info.error, true);
    }
  }

  async function pasteClipboard() {
    try {
      const t = await navigator.clipboard.readText();
      if (t.trim() === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      setPasteText(t);
      setShowPaste(true);
      flash("Pasted. Check it, then press Add this SVG.");
    } catch {
      flash("Your browser blocked clipboard access. Paste into the box by hand.", true);
    }
  }

  function loadExamples() {
    const room = MAX_FILES - itemsRef.current.length;
    if (room < EXAMPLES.length) {
      flash("There is not enough room for the examples. Clear some files first.", true);
      return;
    }
    const added: Item[] = EXAMPLES.map((ex) => {
      const id = idRef.current;
      idRef.current += 1;
      return { id, name: ex.name, size: new Blob([ex.svg]).size, info: parseSvg(ex.svg) };
    });
    setItems((prev) => prev.concat(added));
    flash("Loaded 3 example SVG files.");
  }

  function downloadOne(it: Item) {
    const out = outputs[it.id];
    if (!out) return;
    saveBlob(names[it.id] ?? "image", out.blob);
  }

  async function downloadAll() {
    const entries: ZipEntry[] = [];
    for (const it of items) {
      const out = outputs[it.id];
      if (out) entries.push({ name: names[it.id] ?? "image-" + it.id, blob: out.blob });
    }
    if (entries.length === 0) {
      flash("Nothing to download yet.", true);
      return;
    }
    if (entries.length === 1) {
      const only = entries[0];
      if (only) saveBlob(only.name, only.blob);
      return;
    }
    try {
      flash("Building the ZIP file...");
      const zip = await buildZip(entries);
      saveBlob("svg-converted-" + stamp() + ".zip", zip);
      flash("ZIP ready with " + entries.length + " images.");
    } catch {
      flash("Could not build the ZIP file. Download the images one by one.", true);
    }
  }

  async function shareAll() {
    const files: File[] = [];
    for (const it of items) {
      const out = outputs[it.id];
      if (out) files.push(new File([out.blob], names[it.id] ?? "image", { type: out.mime }));
    }
    if (files.length === 0) {
      flash("Nothing to share yet.", true);
      return;
    }
    try {
      if (!navigator.canShare({ files })) {
        flash("This browser cannot share these files. Use Download instead.", true);
        return;
      }
      await navigator.share({ files, title: "Converted images" });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        flash("Sharing failed. Use Download instead.", true);
      }
    }
  }

  async function copyImage(it: Item) {
    const out = outputs[it.id];
    if (!out) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ [out.mime]: out.blob })]);
      flash("Image copied. Paste it into your document or chat.");
    } catch {
      flash("Your browser could not copy the image. Use Download instead.", true);
    }
  }

  async function copyDataUrl(it: Item) {
    const out = outputs[it.id];
    if (!out) return;
    try {
      const dataUrl = await blobToDataUrl(out.blob);
      const ok = await copyText(dataUrl);
      flash(ok ? "Data URL copied (" + dataUrl.length + " characters)." : "Copy failed.", !ok);
    } catch {
      flash("Could not create the data URL.", true);
    }
  }

  async function copyNames() {
    const list: string[] = [];
    for (const it of items) {
      if (outputs[it.id]) list.push(names[it.id] ?? "image");
    }
    if (list.length === 0) {
      flash("No converted files yet.", true);
      return;
    }
    const ok = await copyText(list.join("\n"));
    flash(ok ? "File names copied." : "Copy failed.", !ok);
  }

  function downloadReport() {
    const rows: ReportRow[] = items.map((it) => {
      const out = outputs[it.id];
      const err = errors[it.id] ?? "";
      return {
        file: it.name,
        status: out ? "ok" : "error",
        svgWidth: it.info.width,
        svgHeight: it.info.height,
        outputFile: out ? (names[it.id] ?? "") : "",
        outputWidth: out ? out.width : 0,
        outputHeight: out ? out.height : 0,
        outputBytes: out ? out.bytes : 0,
        message: err,
      };
    });
    const blob = new Blob([buildReportCsv(rows)], { type: "text/csv;charset=utf-8" });
    saveBlob("svg-conversion-report-" + stamp() + ".csv", blob);
  }

  function resetOptions() {
    setOpts(DEFAULT_OPTIONS);
    try {
      window.localStorage.removeItem(SETTINGS_KEY);
    } catch {
      flash("Options reset.");
      return;
    }
    flash("Options reset to defaults.");
  }

  const readyCount = items.filter((it) => Boolean(outputs[it.id])).length;
  const totalBytes = items.reduce((sum, it) => {
    const out = outputs[it.id];
    return sum + (out ? out.bytes : 0);
  }, 0);
  const sample = items.find((it) => it.info.ok);
  const sampleSize = sample ? computeSize(sample.info, opts) : undefined;
  const fmt = formatOf(opts.format);
  const canAct = !busy && readyCount > 0;

  return (
    <div className="grid gap-4">
      <div
        className="card"
        style={dragging ? activeStyle : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void addFiles(Array.from(e.dataTransfer.files));
        }}
      >
        <h2 className="text-lg font-semibold">1. Add your SVG files</h2>
        <p className="mt-1 text-sm opacity-80">
          Drop .svg files here, choose them, or paste SVG code. Up to {MAX_FILES} files, 20 MB each.
          Nothing is uploaded.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={() => fileInput.current?.click()}>
            <Svg d={ICON_UPLOAD} /> Add SVG files
          </button>
          <button type="button" className={btn} onClick={() => setShowPaste((v) => !v)}>
            <Svg d={ICON_PASTE} /> {showPaste ? "Hide paste box" : "Paste SVG code"}
          </button>
          <button type="button" className={btn} onClick={loadExamples}>
            <Svg d={ICON_SPARK} /> Load 3 examples
          </button>
          <button
            type="button"
            className={btn}
            disabled={items.length === 0}
            onClick={() => {
              setItems([]);
              flash("All files removed.");
            }}
          >
            <Svg d={ICON_TRASH} /> Clear all
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".svg,image/svg+xml"
          multiple
          className="hidden"
          onChange={(e) => {
            const list = e.target.files ? Array.from(e.target.files) : [];
            void addFiles(list);
            e.target.value = "";
          }}
        />
        {showPaste ? (
          <div className="mt-3">
            <textarea
              className="input font-mono text-xs"
              rows={6}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste your SVG code here, starting with the svg tag"
              aria-label="SVG code"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={primary} onClick={addPasted}>
                <Svg d={ICON_UPLOAD} /> Add this SVG
              </button>
              <button type="button" className={btn} onClick={() => void pasteClipboard()}>
                <Svg d={ICON_PASTE} /> Paste from clipboard
              </button>
              <button
                type="button"
                className={btn}
                disabled={pasteText === ""}
                onClick={() => setPasteText("")}
              >
                <Svg d={ICON_TRASH} /> Clear box
              </button>
            </div>
          </div>
        ) : null}
        <p
          role="status"
          aria-live="polite"
          className={"mt-3 min-h-5 text-sm " + (noticeBad ? "text-red-600" : "text-green-600")}
        >
          {notice}
        </p>
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold">2. Choose format and size</h2>

        <p className="mt-3 text-sm font-medium">Format</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              className="chip"
              aria-pressed={opts.format === f.id}
              style={opts.format === f.id ? activeStyle : borderStyle}
              onClick={() => setOpt({ format: f.id })}
            >
              {f.label}
            </button>
          ))}
        </div>

        <p className="mt-4 text-sm font-medium">Size</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SIZE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="chip"
              aria-pressed={opts.sizeMode === m.id}
              style={opts.sizeMode === m.id ? activeStyle : borderStyle}
              onClick={() => setOpt({ sizeMode: m.id })}
            >
              {m.label}
            </button>
          ))}
        </div>
        {opts.sizeMode === "scale" ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {SCALE_LIST.map((s) => (
              <button
                key={s}
                type="button"
                className="chip"
                aria-pressed={opts.scale === s}
                style={opts.scale === s ? activeStyle : borderStyle}
                onClick={() => setOpt({ scale: s })}
              >
                {s}x
              </button>
            ))}
          </div>
        ) : null}
        {opts.sizeMode === "width" ? (
          <div className="mt-2 grid gap-2">
            <div style={{ maxWidth: 220 }}>
              <NumberField
                label="Width in pixels"
                value={opts.width}
                min={1}
                max={8192}
                onCommit={(n) => setOpt({ width: n })}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {WIDTH_PRESETS.map((w) => (
                <button
                  key={w}
                  type="button"
                  className="chip"
                  aria-pressed={opts.width === w}
                  style={opts.width === w ? activeStyle : borderStyle}
                  onClick={() => setOpt({ width: w })}
                >
                  {w} px
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {opts.sizeMode === "height" ? (
          <div className="mt-2" style={{ maxWidth: 220 }}>
            <NumberField
              label="Height in pixels"
              value={opts.height}
              min={1}
              max={8192}
              onCommit={(n) => setOpt({ height: n })}
            />
          </div>
        ) : null}
        {sampleSize ? (
          <p className="mt-2 text-xs opacity-70">
            {sampleSize.error === ""
              ? "First file will be " + sampleSize.width + " x " + sampleSize.height + " px."
              : sampleSize.error}
          </p>
        ) : null}

        <p className="mt-4 text-sm font-medium">Background</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {BACKGROUNDS.map((b) => (
            <button
              key={b.id}
              type="button"
              className="chip"
              aria-pressed={opts.background === b.id}
              style={opts.background === b.id ? activeStyle : borderStyle}
              onClick={() => setOpt({ background: b.id })}
            >
              {b.label}
            </button>
          ))}
          {opts.background === "custom" ? (
            <input
              type="color"
              aria-label="Custom background colour"
              value={validHex(opts.customColor) ? opts.customColor : "#ffffff"}
              onChange={(e) => setOpt({ customColor: e.target.value })}
              style={{ width: 44, height: 32, padding: 0, background: "transparent" }}
            />
          ) : null}
        </div>
        {!fmt.alpha && opts.background === "transparent" ? (
          <p className="mt-2 text-xs opacity-70">
            JPG cannot keep transparency, so white is used behind your graphic.
          </p>
        ) : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div style={{ maxWidth: 220 }}>
            <NumberField
              label="Padding around the image (px)"
              value={opts.padding}
              min={0}
              max={1000}
              onCommit={(n) => setOpt({ padding: n })}
            />
          </div>
          {fmt.lossy ? (
            <label className="block text-sm">
              <span className="mb-1 block opacity-80">Quality: {opts.quality}</span>
              <input
                type="range"
                min={10}
                max={100}
                step={1}
                value={opts.quality}
                onChange={(e) => setOpt({ quality: clampInt(parseInt(e.target.value, 10), 10, 100) })}
                style={{ width: "100%" }}
              />
            </label>
          ) : null}
        </div>
        <div className="mt-3">
          <button type="button" className={btn} onClick={resetOptions}>
            <Svg d={ICON_RESET} /> Reset options
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold">3. Your converted images</h2>

        {items.length === 0 ? (
          <ul className="mt-3 list-disc pl-5 text-sm opacity-80">
            <li>Add one or more SVG files above, or press Load 3 examples to see how it works.</li>
            <li>Pick PNG, JPG or WebP, then a scale or an exact size.</li>
            <li>The images update by themselves. Download each one or all in a ZIP.</li>
          </ul>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Stat label="SVG files" value={String(items.length)} />
              <Stat label="Converted" value={busy ? "Working..." : String(readyCount)} />
              <Stat label="Total size" value={formatBytes(totalBytes)} />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={primary} disabled={!canAct} onClick={() => void downloadAll()}>
                <Svg d={ICON_DOWNLOAD} /> {readyCount > 1 ? "Download all (.zip)" : "Download"}
              </button>
              {canShare ? (
                <button type="button" className={btn} disabled={!canAct} onClick={() => void shareAll()}>
                  <Svg d={ICON_SHARE} /> Share
                </button>
              ) : null}
              <button type="button" className={btn} disabled={!canAct} onClick={downloadReport}>
                <Svg d={ICON_LIST} /> Report .csv
              </button>
              <button type="button" className={btn} disabled={!canAct} onClick={() => void copyNames()}>
                <Svg d={ICON_COPY} /> Copy file names
              </button>
            </div>

            <ul className="mt-4 grid gap-3">
              {items.map((it) => {
                const out = outputs[it.id];
                const err = errors[it.id] ?? "";
                const outName = names[it.id] ?? "image";
                return (
                  <li key={it.id} className="card" style={{ padding: 12 }}>
                    <div className="flex flex-wrap items-start gap-3">
                      <div
                        style={{
                          ...checker,
                          width: 160,
                          height: 120,
                          borderRadius: 8,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          overflow: "hidden",
                          flexShrink: 0,
                        }}
                      >
                        {out ? (
                          <img
                            src={out.url}
                            alt={outName}
                            style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
                          />
                        ) : (
                          <span className="text-xs opacity-70">
                            {err !== "" ? "No preview" : "Converting..."}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="break-all font-medium">
                          <Svg d={ICON_FILE} /> {it.name}
                        </p>
                        <p className="text-xs opacity-70">
                          {it.info.ok
                            ? "SVG " + fmtNum(it.info.width) + " x " + fmtNum(it.info.height) + " px, "
                            : ""}
                          {formatBytes(it.size)}
                        </p>
                        {out ? (
                          <p className="mt-1 text-sm">
                            {outName}: {out.width} x {out.height} px, {formatBytes(out.bytes)}
                          </p>
                        ) : null}
                        {err !== "" ? (
                          <p className="mt-1 text-sm text-red-600" role="alert">
                            {err}
                          </p>
                        ) : null}
                        {it.info.warnings.map((w, i) => (
                          <p key={i} className="mt-1 text-xs text-amber-600">
                            {w}
                          </p>
                        ))}
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            className={btn}
                            disabled={!out || busy}
                            onClick={() => downloadOne(it)}
                          >
                            <Svg d={ICON_DOWNLOAD} /> Download
                          </button>
                          {canCopyImg && opts.format === "png" ? (
                            <button
                              type="button"
                              className={btn}
                              disabled={!out || busy}
                              onClick={() => void copyImage(it)}
                            >
                              <Svg d={ICON_COPY} /> Copy image
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className={btn}
                            disabled={!out || busy}
                            onClick={() => void copyDataUrl(it)}
                          >
                            <Svg d={ICON_COPY} /> Copy data URL
                          </button>
                          <button
                            type="button"
                            className={btn}
                            onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))}
                          >
                            <Svg d={ICON_TRASH} /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
