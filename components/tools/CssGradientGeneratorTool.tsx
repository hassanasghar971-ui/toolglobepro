"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { CSS_TEXT as T } from "../../lib/css-studio-text";
import {
  DEFAULT_SIZE,
  MAX_LAYERS,
  MAX_STOPS,
  MIN_STOPS,
  SIZES,
  defaultSettings,
  gradientCss,
  gradientPreset,
  gradientTailwind,
  gradientValue,
  insertStop,
  loadSettings,
  newLayer,
  normalizeHex,
  paintGradient,
  radiusCss,
  radiusPreset,
  radiusTailwind,
  radiusValue,
  randomGradient,
  reverseStops,
  saveSettings,
  shadowCss,
  shadowPreset,
  shadowTailwind,
  shadowValue,
  spreadStops,
} from "../../lib/css-studio-engine";
import type { ColorStop, ShadowLayer } from "../../lib/css-studio-engine";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const CHECKER = {
  backgroundImage: "conic-gradient(#d4d4d8 25%, #fafafa 0 50%, #d4d4d8 0 75%, #fafafa 0)",
  backgroundSize: "16px 16px",
};
const QUICK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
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
}

function saveBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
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

function Btn(props: { label: string; kind: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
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

function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (n: number) => void;
}) {
  const set = (n: number): void => props.onChange(Math.min(props.max, Math.max(props.min, n)));
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium">{props.label}</span>
        <span className="tabular-nums" dir="ltr">
          {props.value}
          {props.suffix}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn-ghost inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center"
          aria-label={T.decrease + " " + props.label}
          onClick={() => set(props.value - 1)}
        >
          -
        </button>
        <input
          type="range"
          className="h-11 w-full cursor-pointer"
          min={props.min}
          max={props.max}
          step={1}
          value={props.value}
          aria-label={props.label}
          onChange={(e: ChangeEvent<HTMLInputElement>) => set(Number(e.target.value))}
        />
        <button
          type="button"
          className="btn-ghost inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center"
          aria-label={T.increase + " " + props.label}
          onClick={() => set(props.value + 1)}
        >
          +
        </button>
      </div>
    </div>
  );
}

function ColorField(props: { label: string; value: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState(props.value);
  useEffect(() => {
    setDraft(props.value);
    return undefined;
  }, [props.value]);
  const onText = (e: ChangeEvent<HTMLInputElement>): void => {
    const text = e.target.value;
    setDraft(text);
    const stripped = text.trim().replace("#", "");
    if (stripped.length === 6) {
      const hex = normalizeHex(text);
      if (hex !== "") props.onChange(hex);
    }
  };
  const onBlur = (): void => {
    const hex = normalizeHex(draft);
    if (hex !== "") {
      props.onChange(hex);
      setDraft(hex);
    } else {
      setDraft(props.value);
    }
  };
  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={props.value}
        aria-label={props.label}
        className="h-11 w-12 shrink-0 cursor-pointer rounded border p-0"
        style={borderStyle}
        onChange={(e: ChangeEvent<HTMLInputElement>) => props.onChange(e.target.value)}
      />
      <input
        type="text"
        value={draft}
        dir="ltr"
        spellCheck={false}
        autoCapitalize="none"
        aria-label={props.label}
        className="input min-h-11 w-32 font-mono"
        onChange={onText}
        onBlur={onBlur}
      />
    </div>
  );
}

export default function CssGradientGeneratorTool() {
  const [settings, setSettings] = useState(defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [armed, setArmed] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  useEffect(() => {
    setSettings(loadSettings());
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (loaded) saveSettings(settings);
    return undefined;
  }, [settings, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const flash = (text: string, bad?: boolean): void => {
    setNotice({ text, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  };

  const g = settings.gradient;
  const sh = settings.shadow;
  const rd = settings.radius;
  const tab = settings.tab;
  const size = SIZES.find((s) => s.id === settings.sizeId) ?? DEFAULT_SIZE;
  const cssText = tab === "shadow" ? shadowCss(sh) : tab === "radius" ? radiusCss(rd) : gradientCss(g);
  const twText =
    tab === "shadow" ? shadowTailwind(sh) : tab === "radius" ? radiusTailwind(rd) : gradientTailwind(g);
  const kindLabel = T.kinds.find((k) => k.id === g.kind)?.label ?? g.kind;
  const barText =
    tab === "shadow"
      ? T.barShadow(sh.layers.length)
      : tab === "radius"
        ? T.barRadius(radiusValue(rd))
        : T.barGradient(kindLabel, g.stops.length);

  const setTab = (id: string): void => setSettings((prev) => ({ ...prev, tab: id }));

  const patchGradient = (patch: Partial<typeof g>): void =>
    setSettings((prev) => ({ ...prev, gradient: { ...prev.gradient, ...patch } }));

  const updateStop = (id: number, patch: Partial<ColorStop>): void =>
    setSettings((prev) => ({
      ...prev,
      gradient: {
        ...prev.gradient,
        stops: prev.gradient.stops.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      },
    }));

  const addStop = (): void => {
    if (g.stops.length >= MAX_STOPS) {
      flash(T.maxStops, true);
      return;
    }
    setSettings((prev) => ({
      ...prev,
      gradient: { ...prev.gradient, stops: insertStop(prev.gradient.stops) },
    }));
  };

  const removeStop = (id: number): void => {
    if (g.stops.length <= MIN_STOPS) return;
    setSettings((prev) => ({
      ...prev,
      gradient: { ...prev.gradient, stops: prev.gradient.stops.filter((s) => s.id !== id) },
    }));
  };

  const patchShadow = (patch: Partial<typeof sh>): void =>
    setSettings((prev) => ({ ...prev, shadow: { ...prev.shadow, ...patch } }));

  const updateLayer = (id: number, patch: Partial<ShadowLayer>): void =>
    setSettings((prev) => ({
      ...prev,
      shadow: {
        ...prev.shadow,
        layers: prev.shadow.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      },
    }));

  const addLayer = (): void => {
    if (sh.layers.length >= MAX_LAYERS) {
      flash(T.maxLayers, true);
      return;
    }
    setSettings((prev) => ({
      ...prev,
      shadow: { ...prev.shadow, layers: [...prev.shadow.layers, newLayer()] },
    }));
  };

  const removeLayer = (id: number): void =>
    setSettings((prev) => ({
      ...prev,
      shadow: { ...prev.shadow, layers: prev.shadow.layers.filter((l) => l.id !== id) },
    }));

  const setCorner = (index: number, value: number, which: string): void =>
    setSettings((prev) => {
      const change = (list: number[]): number[] => list.map((n, i) => (i === index ? value : n));
      const h = which === "v" ? prev.radius.h : change(prev.radius.h);
      const v = which === "h" ? prev.radius.v : change(prev.radius.v);
      return { ...prev, radius: { ...prev.radius, h, v } };
    });

  const setAllCorners = (value: number): void =>
    setSettings((prev) => ({
      ...prev,
      radius: { ...prev.radius, h: [value, value, value, value], v: [value, value, value, value] },
    }));

  const setUnit = (unit: string): void =>
    setSettings((prev) => {
      const max = unit === "%" ? 100 : 200;
      const fit = (list: number[]): number[] => list.map((n) => Math.min(max, n));
      return { ...prev, radius: { ...prev.radius, unit, h: fit(prev.radius.h), v: fit(prev.radius.v) } };
    });

  const onCopyCss = async (): Promise<void> => {
    const ok = await copyText(cssText);
    flash(ok ? T.copiedCss : T.copyFailed, !ok);
  };

  const onCopyTailwind = async (): Promise<void> => {
    const ok = await copyText(twText);
    flash(ok ? T.copiedTailwind : T.copyFailed, !ok);
  };

  const onDownloadCss = (): void => {
    saveBlob(T.cssFileName(tab), new Blob([cssText + "\n"], { type: "text/css" }));
    flash(T.cssSaved);
  };

  const onDownloadPng = (): void => {
    const canvas = document.createElement("canvas");
    canvas.width = size.w;
    canvas.height = size.h;
    const ctx = canvas.getContext("2d");
    if (ctx === null) {
      flash(T.pngFailed, true);
      return;
    }
    const ok = paintGradient(ctx, g, size.w, size.h);
    if (!ok) {
      canvas.width = 0;
      flash(T.conicUnsupported, true);
      return;
    }
    canvas.toBlob((blob) => {
      if (blob === null) {
        flash(T.pngFailed, true);
      } else {
        saveBlob("gradient-" + size.w + "x" + size.h + ".png", blob);
        flash(T.pngSaved);
      }
      canvas.width = 0;
    }, "image/png");
  };

  const onShare = async (): Promise<void> => {
    try {
      await navigator.share({ title: T.shareTitle, text: cssText });
    } catch {
      return;
    }
  };

  const onReset = (): void => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setSettings(defaultSettings());
    flash(T.resetDone);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {T.tabs.map((t) => (
          <Chip key={t.id} label={t.label} active={tab === t.id} onClick={() => setTab(t.id)} />
        ))}
      </div>

      {notice.text !== "" ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border p-3 text-sm"
          style={notice.bad ? redStyle : activeStyle}
        >
          {notice.text}
        </div>
      ) : null}

      {tab === "gradient" ? (
        <div className="space-y-4">
          <div className="card space-y-3 p-4">
            <h2 className="text-sm font-semibold">{T.previewTitle}</h2>
            <div className="overflow-hidden rounded-xl border" style={{ ...borderStyle, ...CHECKER }}>
              <div className="h-52 w-full sm:h-64" style={{ background: gradientValue(g) }} />
            </div>
          </div>

          <div className="card space-y-3 p-4">
            <h2 className="text-sm font-semibold">{T.presetsTitle}</h2>
            <div className="flex flex-wrap gap-2">
              {T.gradientPresets.map((p) => (
                <Chip
                  key={p.id}
                  label={p.label}
                  active={false}
                  onClick={() => setSettings((prev) => ({ ...prev, gradient: gradientPreset(p.id) }))}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Btn
                label={T.randomize}
                kind="secondary"
                onClick={() => setSettings((prev) => ({ ...prev, gradient: randomGradient(prev.gradient) }))}
              />
              <Btn
                label={T.reverse}
                kind="secondary"
                onClick={() => patchGradient({ stops: reverseStops(g.stops) })}
              />
              <Btn
                label={T.spreadEven}
                kind="secondary"
                onClick={() => patchGradient({ stops: spreadStops(g.stops) })}
              />
            </div>
          </div>

          <div className="card space-y-4 p-4">
            <h2 className="text-sm font-semibold">{T.typeTitle}</h2>
            <div className="flex flex-wrap gap-2">
              {T.kinds.map((k) => (
                <Chip key={k.id} label={k.label} active={g.kind === k.id} onClick={() => patchGradient({ kind: k.id })} />
              ))}
            </div>
            {g.kind !== "radial" ? (
              <div className="space-y-2">
                <Slider
                  label={g.kind === "conic" ? T.startAngle : T.angleLabel}
                  value={g.angle}
                  min={0}
                  max={360}
                  suffix={"°"}
                  onChange={(n) => patchGradient({ angle: n })}
                />
                <div className="flex flex-wrap gap-2" aria-label={T.quickAnglesTitle}>
                  {QUICK_ANGLES.map((a) => (
                    <Chip key={a} label={a + "°"} active={g.angle === a} onClick={() => patchGradient({ angle: a })} />
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <h3 className="text-sm font-medium">{T.shapeTitle}</h3>
                <div className="flex flex-wrap gap-2">
                  {T.shapes.map((s) => (
                    <Chip key={s.id} label={s.label} active={g.shape === s.id} onClick={() => patchGradient({ shape: s.id })} />
                  ))}
                </div>
              </div>
            )}
            {g.kind !== "linear" ? (
              <div className="space-y-3">
                <Slider label={T.posXLabel} value={g.posX} min={0} max={100} suffix="%" onChange={(n) => patchGradient({ posX: n })} />
                <Slider label={T.posYLabel} value={g.posY} min={0} max={100} suffix="%" onChange={(n) => patchGradient({ posY: n })} />
              </div>
            ) : null}
          </div>

          <div className="card space-y-3 p-4">
            <h2 className="text-sm font-semibold">{T.stopsTitle}</h2>
            {g.stops.map((s, index) => (
              <div key={s.id} className="space-y-3 rounded-xl border p-3" style={borderStyle}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{T.stopTitle(index + 1)}</span>
                  <Btn
                    label={T.removeStop}
                    kind="ghost"
                    disabled={g.stops.length <= MIN_STOPS}
                    onClick={() => removeStop(s.id)}
                  />
                </div>
                <ColorField label={T.colourLabel} value={s.color} onChange={(hex) => updateStop(s.id, { color: hex })} />
                <Slider label={T.opacityLabel} value={s.alpha} min={0} max={100} suffix="%" onChange={(n) => updateStop(s.id, { alpha: n })} />
                <Slider label={T.positionLabel} value={s.pos} min={0} max={100} suffix="%" onChange={(n) => updateStop(s.id, { pos: n })} />
              </div>
            ))}
            <Btn label={T.addStop} kind="secondary" disabled={g.stops.length >= MAX_STOPS} onClick={addStop} />
          </div>

          <div className="card space-y-3 p-4">
            <h2 className="text-sm font-semibold">{T.sizeTitle}</h2>
            <div className="flex flex-wrap gap-2">
              {SIZES.map((s) => (
                <Chip
                  key={s.id}
                  label={s.label}
                  active={settings.sizeId === s.id}
                  onClick={() => setSettings((prev) => ({ ...prev, sizeId: s.id }))}
                />
              ))}
            </div>
            <p className="text-sm opacity-80">{T.pngInfo(size.w, size.h)}</p>
            <Btn label={T.downloadPng} kind="secondary" onClick={onDownloadPng} />
          </div>
        </div>
      ) : null}

      {tab === "shadow" ? (
        <div className="space-y-4">
          <div className="card space-y-3 p-4">
            <h2 className="text-sm font-semibold">{T.previewTitle}</h2>
            <div
              className="flex min-h-64 items-center justify-center rounded-xl border p-10"
              style={{ ...borderStyle, background: sh.pageColor }}
            >
              <div
                className="h-40 w-40"
                style={{
                  background: sh.boxColor,
                  borderRadius: sh.radius + "px",
                  boxShadow: shadowValue(sh.layers),
                }}
              />
            </div>
          </div>

          <div className="card space-y-3 p-4">
            <h2 className="text-sm font-semibold">{T.presetsTitle}</h2>
            <div className="flex flex-wrap gap-2">
              {T.shadowPresets.map((p) => (
                <Chip
                  key={p.id}
                  label={p.label}
                  active={false}
                  onClick={() => setSettings((prev) => ({ ...prev, shadow: shadowPreset(p.id) }))}
                />
              ))}
            </div>
          </div>

          <div className="card space-y-4 p-4">
            <div className="space-y-1">
              <span className="text-sm font-medium">{T.pageColour}</span>
              <ColorField label={T.pageColour} value={sh.pageColor} onChange={(hex) => patchShadow({ pageColor: hex })} />
            </div>
            <div className="space-y-1">
              <span className="text-sm font-medium">{T.boxColour}</span>
              <ColorField label={T.boxColour} value={sh.boxColor} onChange={(hex) => patchShadow({ boxColor: hex })} />
            </div>
            <Slider label={T.cornerLabel} value={sh.radius} min={0} max={100} suffix="px" onChange={(n) => patchShadow({ radius: n })} />
          </div>

          <div className="card space-y-3 p-4">
            <h2 className="text-sm font-semibold">{T.layersTitle}</h2>
            {sh.layers.length === 0 ? (
              <div className="rounded-lg border p-3 text-sm" style={amberStyle}>
                {T.noLayers}
              </div>
            ) : null}
            {sh.layers.map((l, index) => (
              <div key={l.id} className="space-y-3 rounded-xl border p-3" style={borderStyle}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{T.layerTitle(index + 1)}</span>
                  <div className="flex flex-wrap gap-2">
                    <Chip label={T.insetLabel} active={l.inset} onClick={() => updateLayer(l.id, { inset: !l.inset })} />
                    <Btn label={T.removeLayer} kind="ghost" onClick={() => removeLayer(l.id)} />
                  </div>
                </div>
                <Slider label={T.xLabel} value={l.x} min={-100} max={100} suffix="px" onChange={(n) => updateLayer(l.id, { x: n })} />
                <Slider label={T.yLabel} value={l.y} min={-100} max={100} suffix="px" onChange={(n) => updateLayer(l.id, { y: n })} />
                <Slider label={T.blurLabel} value={l.blur} min={0} max={200} suffix="px" onChange={(n) => updateLayer(l.id, { blur: n })} />
                <Slider label={T.spreadLabel} value={l.spread} min={-100} max={100} suffix="px" onChange={(n) => updateLayer(l.id, { spread: n })} />
                <ColorField label={T.colourLabel} value={l.color} onChange={(hex) => updateLayer(l.id, { color: hex })} />
                <Slider label={T.opacityLabel} value={l.alpha} min={0} max={100} suffix="%" onChange={(n) => updateLayer(l.id, { alpha: n })} />
              </div>
            ))}
            <Btn label={T.addLayer} kind="secondary" disabled={sh.layers.length >= MAX_LAYERS} onClick={addLayer} />
          </div>
        </div>
      ) : null}

      {tab === "radius" ? (
        <div className="space-y-4">
          <div className="card space-y-3 p-4">
            <h2 className="text-sm font-semibold">{T.previewTitle}</h2>
            <div className="flex min-h-56 items-center justify-center rounded-xl border p-6" style={borderStyle}>
              <div
                className="h-40 w-60 max-w-full"
                style={{ background: "linear-gradient(135deg, #6366f1, #ec4899)", borderRadius: radiusValue(rd) }}
              />
            </div>
          </div>

          <div className="card space-y-3 p-4">
            <h2 className="text-sm font-semibold">{T.presetsTitle}</h2>
            <div className="flex flex-wrap gap-2">
              {T.radiusPresets.map((p) => (
                <Chip
                  key={p.id}
                  label={p.label}
                  active={false}
                  onClick={() => setSettings((prev) => ({ ...prev, radius: radiusPreset(p.id) }))}
                />
              ))}
            </div>
          </div>

          <div className="card space-y-4 p-4">
            <div className="flex flex-wrap gap-2">
              {T.modes.map((m) => (
                <Chip
                  key={m.id}
                  label={m.label}
                  active={rd.advanced === (m.id === "advanced")}
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      radius: { ...prev.radius, advanced: m.id === "advanced", v: m.id === "advanced" ? prev.radius.v : prev.radius.h },
                    }))
                  }
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {T.units.map((u) => (
                <Chip key={u.id} label={u.label} active={rd.unit === u.id} onClick={() => setUnit(u.id)} />
              ))}
            </div>
            <Slider
              label={T.allCorners}
              value={rd.h[0] ?? 0}
              min={0}
              max={rd.unit === "%" ? 100 : 200}
              suffix={rd.unit}
              onChange={setAllCorners}
            />
            {!rd.advanced
              ? T.cornerNames.map((name, i) => (
                  <Slider
                    key={name}
                    label={name}
                    value={rd.h[i] ?? 0}
                    min={0}
                    max={rd.unit === "%" ? 100 : 200}
                    suffix={rd.unit}
                    onChange={(n) => setCorner(i, n, "both")}
                  />
                ))
              : null}
            {rd.advanced
              ? T.cornerNames.map((name, i) => (
                  <div key={name} className="space-y-3 rounded-xl border p-3" style={borderStyle}>
                    <Slider
                      label={name + T.acrossSuffix}
                      value={rd.h[i] ?? 0}
                      min={0}
                      max={rd.unit === "%" ? 100 : 200}
                      suffix={rd.unit}
                      onChange={(n) => setCorner(i, n, "h")}
                    />
                    <Slider
                      label={name + T.downSuffix}
                      value={rd.v[i] ?? 0}
                      min={0}
                      max={rd.unit === "%" ? 100 : 200}
                      suffix={rd.unit}
                      onChange={(n) => setCorner(i, n, "v")}
                    />
                  </div>
                ))
              : null}
          </div>
        </div>
      ) : null}

      <div className="card space-y-3 p-4">
        <h2 className="text-sm font-semibold">{T.cssTitle}</h2>
        <pre
          className="overflow-x-auto rounded-lg border p-3 text-xs"
          style={borderStyle}
          dir="ltr"
        >
          {cssText}
        </pre>
        <h2 className="text-sm font-semibold">{T.tailwindTitle}</h2>
        <pre
          className="overflow-x-auto rounded-lg border p-3 text-xs"
          style={borderStyle}
          dir="ltr"
        >
          {twText}
        </pre>
        <div className="flex flex-wrap gap-2">
          {canShare ? (
            <Btn
              label={T.share}
              kind="secondary"
              onClick={() => {
                void onShare();
              }}
            />
          ) : null}
          <Btn label={armed ? T.resetArmed : T.resetAll} kind="ghost" onClick={onReset} />
        </div>
      </div>

      <div className="card space-y-2 p-4">
        <h2 className="text-sm font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm opacity-90">
          {T.limits.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>

      <div
        className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2"
        style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)", borderColor: "rgba(128,128,128,0.35)" }}
      >
        <div className="flex items-center gap-2">
          {tab === "gradient" ? (
            <div
              className="h-9 w-14 shrink-0 rounded-md border"
              style={{ ...borderStyle, background: gradientValue(g) }}
            />
          ) : null}
          <p className="min-w-0 truncate text-xs" dir="ltr">
            {barText}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn
            label={T.copyCss}
            kind="primary"
            onClick={() => {
              void onCopyCss();
            }}
          />
          <Btn
            label={T.copyTailwind}
            kind="secondary"
            onClick={() => {
              void onCopyTailwind();
            }}
          />
          <Btn label={T.downloadCss} kind="secondary" onClick={onDownloadCss} />
        </div>
      </div>
    </div>
  );
}
