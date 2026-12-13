"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, ReactNode } from "react";
import {
  FIT_IDS,
  FONT_IDS,
  MAX_FILE_BYTES,
  MAX_PIXELS,
  PREVIEW_SIZES,
  SHAPE_IDS,
  buildHead,
  buildManifest,
  buildPack,
  cleanHex,
  defaultSettings,
  emptyPack,
  limitText,
  loadSettings,
  renderIcon,
  saveSettings,
} from "../../lib/favicon-engine";
import type { PackFile, Settings } from "../../lib/favicon-engine";
import { FAVICON_TEXT as T, FILE_NOTE, FIT_TEXT, FONT_TEXT, SHAPE_TEXT } from "../../lib/favicon-text";

interface LoadedImage {
  name: string;
  element: HTMLImageElement;
  width: number;
  height: number;
  bytes: number;
  vector: boolean;
}

interface Preview {
  size: number;
  url: string;
}

const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BAR = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};
const SWATCH = { background: "rgba(128,128,128,0.25)" };
const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";

function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function readWithReader(blob: Blob): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error("read"));
      }
    };
    reader.onerror = () => {
      reject(new Error("read"));
    };
    reader.readAsArrayBuffer(blob);
  });
}

async function tryRead(blob: Blob): Promise<ArrayBuffer> {
  try {
    return await blob.arrayBuffer();
  } catch {
    return await readWithReader(blob);
  }
}

async function readFileBytes(blob: Blob): Promise<ArrayBuffer> {
  const waits = [0, 300, 900];
  for (const wait of waits) {
    if (wait > 0) {
      await pause(wait);
    }
    try {
      return await tryRead(blob);
    } catch {
      continue;
    }
  }
  throw new Error("read");
}

function loadElement(url: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => {
      resolve(el);
    };
    el.onerror = () => {
      reject(new Error("decode"));
    };
    el.src = url;
  });
}

function guessType(name: string, type: string): string {
  if (type.startsWith("image/")) {
    return type;
  }
  const lower = name.toLowerCase();
  if (lower.endsWith(".svg")) {
    return "image/svg+xml";
  }
  if (lower.endsWith(".png")) {
    return "image/png";
  }
  if (lower.endsWith(".jpg")) {
    return "image/jpeg";
  }
  if (lower.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  if (lower.endsWith(".webp")) {
    return "image/webp";
  }
  if (lower.endsWith(".gif")) {
    return "image/gif";
  }
  return type;
}

function formatBytes(n: number): string {
  if (n < 1024) {
    return n + " B";
  }
  if (n < 1048576) {
    return (n / 1024).toFixed(1) + " KB";
  }
  return (n / 1048576).toFixed(1) + " MB";
}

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
    if (navigator.clipboard !== undefined) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return legacyCopy(text);
  }
  return legacyCopy(text);
}

function saveBytes(name: string, bytes: Uint8Array, mime: string): void {
  const blob = new Blob([bytes as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 15000);
}

function Btn(props: { label: string; kind: string; onClick: () => void; disabled?: boolean }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={cls + " " + BTN} disabled={props.disabled === true} onClick={props.onClick}>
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
      style={props.on ? ACTIVE : BORDER}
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

function ColorField(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input
        type="color"
        value={props.value}
        onChange={(e) => {
          props.onChange(cleanHex(e.target.value, props.value));
        }}
        className="h-11 w-14 cursor-pointer rounded border p-1"
        style={BORDER}
        aria-label={props.label}
      />
      <span>{props.label}</span>
      <span className="font-mono text-xs opacity-70" dir="ltr">
        {props.value}
      </span>
    </label>
  );
}

function TabMock(props: { icon: string; dark: boolean; title: string }) {
  const bg = props.dark ? "#202124" : "#ffffff";
  const fg = props.dark ? "#e8eaed" : "#202124";
  return (
    <div
      className="flex min-h-11 items-center gap-2 rounded-t-lg border px-3 text-sm"
      style={{ background: bg, color: fg, borderColor: "rgba(128,128,128,0.35)" }}
    >
      {props.icon.length > 0 ? <img src={props.icon} width={16} height={16} alt="" /> : null}
      <span className="truncate">{props.title}</span>
    </div>
  );
}

export default function FaviconGeneratorTool() {
  const [s, setS] = useState(() => defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [images, setImages] = useState([] as LoadedImage[]);
  const [previews, setPreviews] = useState([] as Preview[]);
  const [pack, setPack] = useState(() => emptyPack());
  const [packing, setPacking] = useState(false);
  const [packFailed, setPackFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [readFailed, setReadFailed] = useState(false);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [armed, setArmed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pickKey, setPickKey] = useState(0);
  const runRef = useRef(0);
  const loadRef = useRef(0);
  const urlRef = useRef("");
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const pickRef = useRef(null as unknown as HTMLInputElement);
  const previewRef = useRef(null as unknown as HTMLDivElement);

  const image = images.length > 0 ? images[0] : undefined;
  const needsImage = s.source === "image" && image === undefined;

  const patch = (p: Partial<Settings>) => {
    setS((prev) => ({ ...prev, ...p }));
  };

  const flash = (text: string, bad?: boolean) => {
    window.clearTimeout(noticeTimer.current);
    setNotice({ text: text, bad: bad === true });
    noticeTimer.current = window.setTimeout(() => {
      setNotice({ text: "", bad: false });
    }, 4200);
  };

  const dropImage = () => {
    loadRef.current += 1;
    if (urlRef.current.length > 0) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = "";
    }
    setImages([]);
    setReadFailed(false);
  };

  const ingest = async (blob: Blob, rawName: string): Promise<void> => {
    const type = guessType(rawName, blob.type);
    if (!type.startsWith("image/")) {
      flash(T.notImage, true);
      return;
    }
    if (blob.size > MAX_FILE_BYTES) {
      flash(T.tooBig, true);
      return;
    }
    const mine = loadRef.current + 1;
    loadRef.current = mine;
    setBusy(true);
    setReadFailed(false);
    let url = "";
    try {
      const bytes = await readFileBytes(blob);
      const copy = new Blob([bytes as BlobPart], { type: type });
      url = URL.createObjectURL(copy);
      const element = await loadElement(url);
      if (loadRef.current !== mine) {
        URL.revokeObjectURL(url);
        return;
      }
      const w = element.naturalWidth;
      const h = element.naturalHeight;
      if (w * h > MAX_PIXELS) {
        URL.revokeObjectURL(url);
        flash(T.tooManyPixels, true);
        return;
      }
      const old = urlRef.current;
      urlRef.current = url;
      if (old.length > 0) {
        URL.revokeObjectURL(old);
      }
      setImages([
        {
          name: rawName,
          element: element,
          width: w > 0 ? w : 512,
          height: h > 0 ? h : 512,
          bytes: blob.size,
          vector: type === "image/svg+xml",
        },
      ]);
      patch({ source: "image" });
      flash(T.fileLoaded(rawName));
      window.setTimeout(() => {
        try {
          previewRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch {
          return;
        }
      }, 150);
    } catch {
      if (url.length > 0) {
        URL.revokeObjectURL(url);
      }
      setReadFailed(true);
      setPickKey((k) => k + 1);
    } finally {
      if (loadRef.current === mine) {
        setBusy(false);
      }
    }
  };

  const ingestRef = useRef(ingest);

  useEffect(() => {
    ingestRef.current = ingest;
  });

  useEffect(() => {
    setS(loadSettings());
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    const id = window.setTimeout(() => {
      saveSettings(s);
    }, 300);
    return () => {
      window.clearTimeout(id);
    };
  }, [s, loaded]);

  useEffect(() => {
    const el = image === undefined ? undefined : image.element;
    const list: Preview[] = [];
    for (const size of PREVIEW_SIZES) {
      list.push({ size: size, url: renderIcon(size, s, el, size === 180).toDataURL("image/png") });
    }
    setPreviews(list);
    return undefined;
  }, [s, image]);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    if (needsImage) {
      runRef.current += 1;
      setPack(emptyPack());
      setPacking(false);
      setPackFailed(false);
      return undefined;
    }
    const run = runRef.current + 1;
    runRef.current = run;
    setPacking(true);
    setPackFailed(false);
    const id = window.setTimeout(() => {
      buildPack(s, image === undefined ? undefined : image.element)
        .then((result) => {
          if (runRef.current === run) {
            setPack(result);
            setPacking(false);
          }
        })
        .catch(() => {
          if (runRef.current === run) {
            setPackFailed(true);
            setPacking(false);
          }
        });
    }, 250);
    return () => {
      window.clearTimeout(id);
    };
  }, [s, image, needsImage, loaded]);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      const pic = files.find((f) => f.type.startsWith("image/"));
      if (pic !== undefined) {
        e.preventDefault();
        void ingestRef.current(pic, pic.name);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("paste", onPaste);
    };
  }, []);

  useEffect(() => {
    return () => {
      runRef.current += 1;
      loadRef.current += 1;
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      if (urlRef.current.length > 0) {
        URL.revokeObjectURL(urlRef.current);
      }
    };
  }, []);

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []);
    const file = list.length > 0 ? list[0] : undefined;
    if (file === undefined) {
      return;
    }
    setPickKey((k) => k + 1);
    void ingest(file, file.name);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const list = Array.from(e.dataTransfer.files);
    const file = list.length > 0 ? list[0] : undefined;
    if (file === undefined) {
      return;
    }
    void ingest(file, file.name);
  };

  const pasteImage = async () => {
    try {
      if (navigator.clipboard === undefined) {
        flash(T.pasteBlocked, true);
        return;
      }
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith("image/"));
        if (type !== undefined) {
          const blob = await item.getType(type);
          await ingest(blob, "pasted-image");
          return;
        }
      }
      flash(T.pasteNone, true);
    } catch {
      flash(T.pasteBlocked, true);
    }
  };

  const clearImage = () => {
    dropImage();
    flash(T.cleared);
  };

  const loadExample = () => {
    patch({
      source: "text",
      text: "TG",
      background: "#f97316",
      textColor: "#ffffff",
      themeColor: "#f97316",
      shape: "rounded",
      font: "sans",
      bold: true,
      transparent: false,
      padding: 8,
    });
    flash(T.exampleLoaded);
  };

  const copyHead = () => {
    void copyText(buildHead(s)).then((ok) => {
      flash(ok ? T.copied : T.copyFailed, !ok);
    });
  };

  const copyManifest = () => {
    void copyText(buildManifest(s)).then((ok) => {
      flash(ok ? T.copied : T.copyFailed, !ok);
    });
  };

  const downloadZip = () => {
    saveBytes("favicon-package.zip", pack.zip, "application/zip");
    flash(T.zipSaved);
  };

  const downloadFile = (f: PackFile) => {
    saveBytes(f.name, f.bytes, f.mime);
    flash(T.fileSaved(f.name));
  };

  const downloadIco = () => {
    const ico = pack.files.find((f) => f.name === "favicon.ico");
    if (ico !== undefined) {
      downloadFile(ico);
    }
  };

  const resetAll = () => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    dropImage();
    setS(defaultSettings());
    flash(T.resetDone);
  };

  const small = image !== undefined && !image.vector && Math.min(image.width, image.height) < 512;
  const notSquare = image !== undefined && image.width !== image.height;
  const preparing = packing ? true : pack.files.length === 0;
  const ready = !needsImage && !preparing && !packFailed;
  const headline = packFailed
    ? T.headFailed
    : needsImage
      ? T.headNeedImage
      : preparing
        ? T.headPacking
        : T.headReady(pack.files.length, formatBytes(pack.zip.length));
  const thumb32 = previews.find((p) => p.size === 32);
  const thumb16 = previews.find((p) => p.size === 16);
  const apple = previews.find((p) => p.size === 180);
  const barIcon = !needsImage && thumb32 !== undefined ? thumb32.url : "";
  const tabIcon = !needsImage && thumb16 !== undefined ? thumb16.url : "";
  const mockTitle = s.appName.trim().length > 0 ? s.appName.trim() : T.mockTitle;

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-80">{T.quickStart}</p>

      <Card title={T.stepSource}>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.stepSource}>
          <Chip label={T.sourceImage} on={s.source === "image"} onClick={() => patch({ source: "image" })} />
          <Chip label={T.sourceText} on={s.source === "text"} onClick={() => patch({ source: "text" })} />
        </div>

        {s.source === "image" ? (
          <div className="space-y-3">
            <div
              className="rounded-xl border-2 border-dashed p-4 text-center"
              style={dragging ? ACTIVE : BORDER}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => {
                setDragging(false);
              }}
              onDrop={onDrop}
            >
              <p className="text-sm">{T.dropHint}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Btn
                  label={busy ? T.loading : T.chooseImage}
                  kind="primary"
                  disabled={busy}
                  onClick={() => {
                    pickRef.current.click();
                  }}
                />
                <Btn
                  label={T.paste}
                  kind="secondary"
                  disabled={busy}
                  onClick={() => {
                    void pasteImage();
                  }}
                />
                <Btn label={T.clearImage} kind="ghost" disabled={image === undefined} onClick={clearImage} />
              </div>
            </div>
            <input key={pickKey} ref={pickRef} type="file" accept="image/*" className="hidden" onChange={onPick} />

            {image !== undefined ? (
              <p className="break-all text-sm" dir="ltr">
                {T.imageInfo(image.name, image.width, image.height, formatBytes(image.bytes))}
              </p>
            ) : (
              <p className="text-sm opacity-80">{T.noImageHint}</p>
            )}

            {image !== undefined && small ? (
              <div role="alert" className="rounded-lg border p-3 text-sm" style={AMBER}>
                {T.soft(image.width, image.height)}
              </div>
            ) : null}

            {notSquare ? <p className="text-sm opacity-80">{T.notSquare}</p> : null}

            {readFailed ? (
              <div role="alert" className="space-y-2 rounded-lg border p-3 text-sm" style={RED}>
                <p>{T.readFailHelp}</p>
                <Btn
                  label={T.refresh}
                  kind="secondary"
                  onClick={() => {
                    window.location.reload();
                  }}
                />
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            <label className="block text-sm">
              <span className="mb-1 block font-medium">{T.textLabel}</span>
              <input
                className="input min-h-11 w-full text-2xl"
                dir="auto"
                maxLength={12}
                value={s.text}
                placeholder={T.textPlaceholder}
                onChange={(e) => patch({ text: limitText(e.target.value) })}
              />
            </label>
            <ColorField label={T.textColor} value={s.textColor} onChange={(v) => patch({ textColor: v })} />
            <div>
              <p className="mb-1 text-sm font-medium">{T.fontLabel}</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {FONT_IDS.map((id) => (
                  <Chip key={id} label={FONT_TEXT[id] ?? id} on={s.font === id} onClick={() => patch({ font: id })} />
                ))}
                <Chip label={T.bold} on={s.bold} onClick={() => patch({ bold: !s.bold })} />
              </div>
            </div>
            <Btn label={T.loadExample} kind="secondary" onClick={loadExample} />
          </div>
        )}
      </Card>

      <Card title={T.stepStyle}>
        <div>
          <p className="mb-1 text-sm font-medium">{T.labelShape}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {SHAPE_IDS.map((id) => (
              <Chip key={id} label={SHAPE_TEXT[id] ?? id} on={s.shape === id} onClick={() => patch({ shape: id })} />
            ))}
          </div>
        </div>

        {s.source === "image" ? (
          <div>
            <p className="mb-1 text-sm font-medium">{T.labelFit}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {FIT_IDS.map((id) => (
                <Chip key={id} label={FIT_TEXT[id] ?? id} on={s.fit === id} onClick={() => patch({ fit: id })} />
              ))}
            </div>
          </div>
        ) : null}

        <div>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="font-medium">{T.labelPadding}</span>
            <span dir="ltr">{s.padding + "%"}</span>
          </div>
          <div className="flex min-h-11 items-center">
            <input
              type="range"
              min={0}
              max={40}
              step={1}
              value={s.padding}
              onChange={(e) => patch({ padding: Number(e.target.value) })}
              className="w-full"
              aria-label={T.labelPadding}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Chip label={T.transparent} on={s.transparent} onClick={() => patch({ transparent: !s.transparent })} />
          <ColorField label={T.background} value={s.background} onChange={(v) => patch({ background: v })} />
        </div>
        <p className="text-xs opacity-70">{T.transparentNote}</p>
      </Card>

      <div ref={previewRef}>
        <Card title={T.stepPreview}>
          {needsImage ? (
            <p className="text-sm opacity-80">{T.noImageHint}</p>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <TabMock icon={tabIcon} dark={false} title={mockTitle} />
                <TabMock icon={tabIcon} dark={true} title={mockTitle} />
              </div>
              <div className="flex flex-wrap items-end gap-4">
                {previews
                  .filter((p) => p.size !== 180)
                  .map((p) => (
                    <figure key={p.size} className="text-center">
                      <img
                        src={p.url}
                        width={p.size}
                        height={p.size}
                        alt=""
                        className="mx-auto rounded"
                        style={SWATCH}
                      />
                      <figcaption className="mt-1 text-xs opacity-70" dir="ltr">
                        {p.size + " px"}
                      </figcaption>
                    </figure>
                  ))}
                {apple !== undefined ? (
                  <figure className="text-center">
                    <img src={apple.url} width={90} height={90} alt="" className="mx-auto rounded" style={SWATCH} />
                    <figcaption className="mt-1 text-xs opacity-70">{T.appleLabel + " 180 px"}</figcaption>
                  </figure>
                ) : null}
              </div>
              <p className="text-xs opacity-70">{T.appleNote}</p>
            </div>
          )}
        </Card>
      </div>

      <Card title={T.stepSite}>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">{T.appName}</span>
          <input
            className="input min-h-11 w-full"
            dir="auto"
            maxLength={60}
            value={s.appName}
            placeholder={T.appNamePlaceholder}
            onChange={(e) => patch({ appName: e.target.value })}
          />
        </label>
        <ColorField label={T.themeColor} value={s.themeColor} onChange={(v) => patch({ themeColor: v })} />
      </Card>

      <Card title={T.stepFiles}>
        {pack.files.length === 0 ? (
          <p className="text-sm opacity-80">{needsImage ? T.headNeedImage : T.headPacking}</p>
        ) : (
          <ul className="space-y-2">
            {pack.files.map((f) => (
              <li
                key={f.name}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                style={BORDER}
              >
                <div className="min-w-0">
                  <div className="break-all font-mono text-sm" dir="ltr">
                    {f.name}
                  </div>
                  <div className="text-xs opacity-70">{(FILE_NOTE[f.name] ?? "") + " · " + formatBytes(f.bytes.length)}</div>
                </div>
                <Btn label={T.download} kind="secondary" onClick={() => downloadFile(f)} />
              </li>
            ))}
          </ul>
        )}

        <div className="space-y-2">
          <p className="text-sm font-medium">{T.headTitle}</p>
          <pre className="overflow-x-auto whitespace-pre rounded-lg border p-3 text-xs" style={BORDER} dir="ltr">
            {buildHead(s)}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Btn label={T.copyHead} kind="primary" onClick={copyHead} />
            <Btn label={T.copyManifest} kind="secondary" onClick={copyManifest} />
          </div>
        </div>
      </Card>

      <Card title={T.limitsTitle}>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </Card>

      <div className="sticky bottom-0 z-10 rounded-xl border p-2" style={BAR}>
        <div className="flex items-center gap-3 px-1 pb-2">
          {barIcon.length > 0 ? <img src={barIcon} width={32} height={32} alt="" className="rounded" /> : null}
          <div className="min-w-0 text-sm font-medium">{headline}</div>
        </div>
        <div role="status" aria-live="polite" className="min-h-5 px-1 text-xs">
          {notice.text.length > 0 ? <span style={{ color: notice.bad ? "#ef4444" : "#16a34a" }}>{notice.text}</span> : null}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Btn label={T.downloadZip} kind="primary" disabled={!ready} onClick={downloadZip} />
          <Btn label={T.copyHead} kind="secondary" onClick={copyHead} />
          <Btn label={T.downloadIco} kind="secondary" disabled={!ready} onClick={downloadIco} />
          <Btn label={T.copyManifest} kind="ghost" onClick={copyManifest} />
          <Btn label={T.loadExample} kind="ghost" onClick={loadExample} />
          <Btn label={armed ? T.resetArmed : T.resetAll} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
