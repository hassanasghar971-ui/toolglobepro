"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  KM_PER_MILE,
  MAX_VALUE,
  PEOPLE_CHIPS,
  computeCompare,
  computeRange,
  computeTrip,
  exampleFor,
  formatMoney,
  fromBase,
  loadSettings,
  niceNumber,
  normalizeDigits,
  parseNumber,
  saveSettings,
  toBase,
  unitById,
  unitDefaults,
  unitsFor,
  volumeById,
  volumeUnitsFor,
} from "../../lib/fuel-economy-engine";
import { FUEL_TEXT } from "../../lib/fuel-economy-text";

const T = FUEL_TEXT;
const START = exampleFor("fuel");

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };

const ICON_COPY = "M9 9h10v11H9z M5 15V4h10";
const ICON_DOWNLOAD = "M12 3v12 M7 11l5 5 5-5 M5 21h14";
const ICON_SHARE = "M12 16V4 M7 9l5-5 5 5 M5 14v6h14v-6";
const ICON_RESET = "M4 12a8 8 0 1 0 3-6.2 M4 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_SWAP = "M7 4L3 8l4 4 M3 8h14 M17 20l4-4-4-4 M21 16H7";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_CLEAR = "M6 6l12 12 M18 6L6 18";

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

function Btn(props: { label: string; icon: string; kind: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "secondary" ? "btn-secondary" : "btn-ghost";
  return (
    <button type="button" className={cls + " " + BTN} disabled={props.disabled === true} onClick={props.onClick}>
      <Svg d={props.icon} />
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

function Stat(props: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border p-3" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="mt-1 break-words text-lg font-semibold">{props.value}</div>
      {props.sub ? <div className="mt-0.5 text-xs opacity-70">{props.sub}</div> : null}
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

function NumberField(props: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{props.label}</span>
      <input
        className="input min-h-11 w-full"
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {props.hint ? <span className="mt-1 block text-xs opacity-70">{props.hint}</span> : null}
    </label>
  );
}

function SelectField(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { id: string; label: string }[];
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{props.label}</span>
      <select className="input min-h-11 w-full" value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        {props.options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* fall back to the older way below */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const done = document.execCommand("copy");
    document.body.removeChild(area);
    return done;
  } catch {
    return false;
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
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function FuelEconomyConverterTool() {
  const [tab, setTab] = useState(DEFAULT_SETTINGS.tab);
  const [family, setFamily] = useState(DEFAULT_SETTINGS.family);
  const [fromUnit, setFromUnit] = useState(DEFAULT_SETTINGS.fromUnit);
  const [toUnit, setToUnit] = useState(DEFAULT_SETTINGS.toUnit);
  const [consUnit, setConsUnit] = useState(DEFAULT_SETTINGS.consUnit);
  const [distUnit, setDistUnit] = useState(DEFAULT_SETTINGS.distUnit);
  const [volUnit, setVolUnit] = useState(DEFAULT_SETTINGS.volUnit);
  const [currency, setCurrency] = useState(DEFAULT_SETTINGS.currency);
  const [convValue, setConvValue] = useState(START.convValue);
  const [dist, setDist] = useState(START.dist);
  const [cons, setCons] = useState(START.cons);
  const [price, setPrice] = useState(START.price);
  const [people, setPeople] = useState(START.people);
  const [roundTrip, setRoundTrip] = useState(false);
  const [tank, setTank] = useState(START.tank);
  const [yearly, setYearly] = useState(START.yearly);
  const [consB, setConsB] = useState(START.consB);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  useEffect(() => {
    const s = loadSettings();
    const ex = exampleFor(s.family);
    setTab(s.tab);
    setFamily(s.family);
    setFromUnit(s.fromUnit);
    setToUnit(s.toUnit);
    setConsUnit(s.consUnit);
    setDistUnit(s.distUnit);
    setVolUnit(s.volUnit);
    setCurrency(s.currency);
    setConvValue(ex.convValue);
    setDist(ex.dist);
    setCons(ex.cons);
    setPrice(ex.price);
    setPeople(ex.people);
    setTank(ex.tank);
    setYearly(ex.yearly);
    setConsB(ex.consB);
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    saveSettings({ tab, family, fromUnit, toUnit, consUnit, distUnit, volUnit, currency });
    return undefined;
  }, [loaded, tab, family, fromUnit, toUnit, consUnit, distUnit, volUnit, currency]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  function flash(text: string, bad: boolean) {
    setNotice({ text, bad });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  }

  function applyFamily(f: string) {
    const d = unitDefaults(f);
    const ex = exampleFor(f);
    setFamily(f);
    setFromUnit(d.fromUnit);
    setToUnit(d.toUnit);
    setConsUnit(d.consUnit);
    setVolUnit(d.volUnit);
    setConvValue(ex.convValue);
    setDist(ex.dist);
    setCons(ex.cons);
    setPrice(ex.price);
    setPeople(ex.people);
    setTank(ex.tank);
    setYearly(ex.yearly);
    setConsB(ex.consB);
    setRoundTrip(false);
  }

  function loadExample() {
    applyFamily(family);
    flash(T.noticeExample, false);
  }

  function clearFields() {
    setConvValue("");
    setDist("");
    setCons("");
    setPrice("");
    setPeople("1");
    setTank("");
    setYearly("");
    setConsB("");
    setRoundTrip(false);
    flash(T.noticeCleared, false);
  }

  function swapUnits() {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  }

  async function pasteNumber() {
    try {
      const text = await navigator.clipboard.readText();
      const found = normalizeDigits(text).match(/\d[\d.,]*/);
      if (found === null) {
        flash(T.noNumber, true);
        return;
      }
      const value = found.join("");
      if (tab === "convert") {
        setConvValue(value);
      } else if (tab === "trip") {
        setDist(value);
      } else if (tab === "compare") {
        setYearly(value);
      } else {
        setTank(value);
      }
      flash(T.pasted(value), false);
    } catch {
      flash(T.pasteFailed, true);
    }
  }

  function resetAll() {
    if (!armed) {
      setArmed(true);
      flash(T.resetArm, false);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setTab(DEFAULT_SETTINGS.tab);
    setDistUnit(DEFAULT_SETTINGS.distUnit);
    setCurrency(DEFAULT_SETTINGS.currency);
    applyFamily(DEFAULT_SETTINGS.family);
    flash(T.resetDone, false);
  }

  const units = unitsFor(family);
  const volumes = volumeUnitsFor(family);
  const vol = volumeById(volUnit);
  const fromU = unitById(fromUnit);
  const toU = unitById(toUnit);
  const consU = unitById(consUnit);
  const priceOptions = volumes.map((v) => ({ id: v.id, label: T.perUnit(v.label) }));
  const tankOptions = volumes.map((v) => ({ id: v.id, label: v.label }));
  const cur = currency.trim();
  const money = (n: number): string => formatMoney(n, cur);
  const small = (n: number): string => (cur === "" ? niceNumber(n) : cur + " " + niceNumber(n));

  const convNum = parseNumber(convValue);
  const convOk = convNum > 0 && convNum <= MAX_VALUE;
  const convBase = convOk ? toBase(fromU, convNum) : 0;
  const convOut = convOk ? fromBase(toU, convBase) : 0;
  const trip = computeTrip(dist, distUnit, cons, consUnit, price, volUnit, people, roundTrip);
  const range = computeRange(tank, volUnit, cons, consUnit);
  const cmp = computeCompare(yearly, distUnit, cons, consB, consUnit, price, volUnit);
  const needLabel = family === "electric" ? T.lblEnergyNeeded : T.lblFuelNeeded;

  function verdictText(): string {
    if (cmp.better === "same") return T.verdictSame;
    const who = cmp.better === "a" ? T.lblCarA : T.lblCarB;
    const pct = niceNumber(cmp.percent);
    if (cmp.hasPrice) return T.verdictCost(who, money(cmp.saving), pct);
    return T.verdictFuel(who, pct);
  }

  function makeSummary(): string {
    const lines: string[] = [T.sumTitle, ""];
    if (tab === "convert") {
      if (!convOk) return "";
      lines.push(niceNumber(convNum) + " " + fromU.label + " = " + niceNumber(convOut) + " " + toU.label, "");
      units.forEach((u) => {
        lines.push(niceNumber(fromBase(u, convBase)) + " " + u.label);
      });
      return lines.join("\n");
    }
    if (tab === "trip") {
      if (trip.error !== "") return "";
      lines.push(T.lblTotalDistance + ": " + niceNumber(trip.km) + " km (" + niceNumber(trip.km / KM_PER_MILE) + " mi)");
      lines.push(T.sumConsumption + ": " + niceNumber(parseNumber(cons)) + " " + consU.label);
      lines.push(needLabel + ": " + niceNumber(trip.amountInUnit) + " " + vol.short);
      if (trip.hasPrice) {
        lines.push(T.lblTotalCost + ": " + money(trip.cost));
        if (trip.people > 1) lines.push(T.lblPerPerson + ": " + money(trip.perPerson));
        lines.push(T.lblPerKm + ": " + small(trip.perKm));
        lines.push(T.lblPerMile + ": " + small(trip.perMile));
      }
      return lines.join("\n");
    }
    if (tab === "compare") {
      if (cmp.error !== "") return "";
      lines.push(T.lblCarA + ": " + niceNumber(cmp.amountA) + " " + vol.short + (cmp.hasPrice ? ", " + money(cmp.costA) : ""));
      lines.push(T.lblCarB + ": " + niceNumber(cmp.amountB) + " " + vol.short + (cmp.hasPrice ? ", " + money(cmp.costB) : ""));
      lines.push("", verdictText());
      return lines.join("\n");
    }
    if (range.error !== "") return "";
    lines.push(T.lblRangeKm + ": " + niceNumber(range.km));
    lines.push(T.lblRangeMiles + ": " + niceNumber(range.miles));
    return lines.join("\n");
  }

  const summary = makeSummary();

  async function copyResult() {
    if (summary === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    const ok = await copyText(summary);
    flash(ok ? T.copied : T.copyFailed, !ok);
  }

  function downloadResult() {
    if (summary === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    saveBlob("fuel-economy-results.txt", new Blob(["\ufeff" + summary], { type: "text/plain;charset=utf-8" }));
    flash(T.downloaded, false);
  }

  async function shareResult() {
    if (summary === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    try {
      await navigator.share({ title: T.title, text: summary });
    } catch {
      /* the person closed the share sheet */
    }
  }

  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-4">
        <h2 className="text-lg font-semibold">{T.introTitle}</h2>
        <p className="text-sm opacity-80">{T.introBody}</p>
        <div className="text-sm font-medium">{T.familyTitle}</div>
        <div className="flex flex-wrap gap-2">
          {T.families.map((f) => (
            <Chip
              key={f.id}
              label={f.label}
              active={family === f.id}
              onClick={() => {
                if (f.id !== family) applyFamily(f.id);
              }}
            />
          ))}
        </div>
        <p className="text-xs opacity-70">{T.familyNote}</p>
        <div className="flex flex-wrap gap-2">
          {T.tabs.map((t) => (
            <Chip key={t.id} label={t.label} active={tab === t.id} onClick={() => setTab(t.id)} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn label={T.btnExample} icon={ICON_SPARK} kind="secondary" onClick={loadExample} />
          <Btn label={T.btnPaste} icon={ICON_PASTE} kind="ghost" onClick={pasteNumber} />
          <Btn label={T.btnClear} icon={ICON_CLEAR} kind="ghost" onClick={clearFields} />
          {tab === "convert" ? <Btn label={T.btnSwap} icon={ICON_SWAP} kind="ghost" onClick={swapUnits} /> : null}
        </div>
      </div>

      {tab === "convert" ? (
        <div className="card space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <NumberField label={T.lblValue} value={convValue} onChange={setConvValue} />
            <SelectField label={T.lblFrom} value={fromUnit} onChange={setFromUnit} options={units} />
            <SelectField label={T.lblTo} value={toUnit} onChange={setToUnit} options={units} />
          </div>
          {convOk ? (
            <div className="space-y-3">
              <div className="rounded-xl border p-3" style={activeStyle}>
                <div className="text-xs opacity-70">{T.resultLabel}</div>
                <div className="mt-1 break-words text-xl font-bold">
                  {niceNumber(convNum) + " " + fromU.label + " = " + niceNumber(convOut) + " " + toU.label}
                </div>
                <div className="mt-1 text-sm opacity-80">{T.directionNote(toU.inverse)}</div>
              </div>
              <div className="text-sm font-medium">{T.allUnitsTitle}</div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {units.map((u) => (
                  <Stat key={u.id} label={u.label} value={niceNumber(fromBase(u, convBase))} />
                ))}
              </div>
              <div className="text-sm font-medium">{T.sampleTitle(fromU.label, toU.label)}</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {fromU.samples.map((s) => (
                  <div key={s} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm" style={borderStyle}>
                    <span>{niceNumber(s) + " " + fromU.label}</span>
                    <span className="font-semibold">{niceNumber(fromBase(toU, toBase(fromU, s))) + " " + toU.label}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Amber text={T.errorText("value")} />
          )}
        </div>
      ) : null}

      {tab === "trip" ? (
        <div className="card space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField label={T.lblDistance} value={dist} onChange={setDist} />
            <SelectField label={T.lblDistanceUnit} value={distUnit} onChange={setDistUnit} options={T.distanceOptions} />
            <NumberField label={T.lblConsumption} value={cons} onChange={setCons} />
            <SelectField label={T.lblConsumptionUnit} value={consUnit} onChange={setConsUnit} options={units} />
            <NumberField label={T.lblPrice} value={price} onChange={setPrice} hint={T.hintPrice} />
            <SelectField label={T.lblPriceUnit} value={volUnit} onChange={setVolUnit} options={priceOptions} />
            <label className="block text-sm">
              <span className="mb-1 block font-medium">{T.lblCurrency}</span>
              <input
                className="input min-h-11 w-full"
                maxLength={6}
                autoComplete="off"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              />
            </label>
            <NumberField label={T.lblPeople} value={people} onChange={setPeople} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip label={T.roundTrip} active={roundTrip} onClick={() => setRoundTrip(!roundTrip)} />
            {PEOPLE_CHIPS.map((n) => (
              <Chip key={n} label={String(n)} active={people.trim() === String(n)} onClick={() => setPeople(String(n))} />
            ))}
          </div>
          {trip.error !== "" ? (
            <Amber text={T.errorText(trip.error)} />
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Stat
                  label={T.lblTotalDistance}
                  value={niceNumber(trip.km) + " km"}
                  sub={niceNumber(trip.km / KM_PER_MILE) + " mi"}
                />
                <Stat
                  label={needLabel}
                  value={niceNumber(trip.amountInUnit) + " " + vol.short}
                  sub={family === "fuel" && vol.id !== "litre" ? niceNumber(trip.amount) + " L" : ""}
                />
                {trip.hasPrice ? (
                  <>
                    <Stat label={T.lblTotalCost} value={money(trip.cost)} />
                    {trip.people > 1 ? <Stat label={T.lblPerPerson} value={money(trip.perPerson)} /> : null}
                    <Stat label={T.lblPerKm} value={small(trip.perKm)} />
                    <Stat label={T.lblPerMile} value={small(trip.perMile)} />
                  </>
                ) : null}
              </div>
              {trip.hasPrice ? null : <div className="text-sm opacity-80">{T.noPriceNote}</div>}
            </div>
          )}
        </div>
      ) : null}

      {tab === "compare" ? (
        <div className="card space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField label={T.lblYearly} value={yearly} onChange={setYearly} />
            <SelectField label={T.lblDistanceUnit} value={distUnit} onChange={setDistUnit} options={T.distanceOptions} />
            <NumberField label={T.lblCarA} value={cons} onChange={setCons} />
            <NumberField label={T.lblConsumptionB} value={consB} onChange={setConsB} />
            <SelectField label={T.lblConsumptionUnit} value={consUnit} onChange={setConsUnit} options={units} />
            <NumberField label={T.lblPrice} value={price} onChange={setPrice} hint={T.hintPrice} />
            <SelectField label={T.lblPriceUnit} value={volUnit} onChange={setVolUnit} options={priceOptions} />
            <label className="block text-sm">
              <span className="mb-1 block font-medium">{T.lblCurrency}</span>
              <input
                className="input min-h-11 w-full"
                maxLength={6}
                autoComplete="off"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              />
            </label>
          </div>
          {cmp.error !== "" ? (
            <Amber text={T.errorText(cmp.error)} />
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: "a", name: T.lblCarA, amount: cmp.amountA, cost: cmp.costA, per: cmp.per100A },
                  { id: "b", name: T.lblCarB, amount: cmp.amountB, cost: cmp.costB, per: cmp.per100B },
                ].map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border p-3"
                    style={cmp.better === c.id ? activeStyle : borderStyle}
                  >
                    <div className="font-semibold">{c.name}</div>
                    <div className="mt-2 text-xs opacity-70">{T.lblAmountYear}</div>
                    <div className="font-semibold">{niceNumber(c.amount) + " " + vol.short}</div>
                    {cmp.hasPrice ? (
                      <>
                        <div className="mt-2 text-xs opacity-70">{T.lblCostYear}</div>
                        <div className="font-semibold">{money(c.cost)}</div>
                        <div className="mt-2 text-xs opacity-70">{T.lblPer100}</div>
                        <div className="font-semibold">{money(c.per)}</div>
                      </>
                    ) : null}
                  </div>
                ))}
              </div>
              <div className="rounded-xl border p-3 text-sm font-medium" style={activeStyle}>
                {verdictText()}
              </div>
              {cmp.hasPrice && cmp.better !== "same" ? (
                <div className="text-sm opacity-80">{T.lblFiveYears + ": " + money(cmp.saving * 5)}</div>
              ) : null}
              {cmp.hasPrice ? null : <div className="text-sm opacity-80">{T.noPriceNote}</div>}
            </div>
          )}
        </div>
      ) : null}

      {tab === "range" ? (
        <div className="card space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField label={T.lblTank} value={tank} onChange={setTank} />
            <SelectField label={T.lblTankUnit} value={volUnit} onChange={setVolUnit} options={tankOptions} />
            <NumberField label={T.lblConsumption} value={cons} onChange={setCons} />
            <SelectField label={T.lblConsumptionUnit} value={consUnit} onChange={setConsUnit} options={units} />
          </div>
          {range.error !== "" ? (
            <Amber text={T.errorText(range.error)} />
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Stat label={T.lblRangeKm} value={niceNumber(range.km) + " km"} />
                <Stat label={T.lblRangeMiles} value={niceNumber(range.miles) + " mi"} />
              </div>
              <div className="text-sm opacity-80">{T.rangeNote}</div>
            </div>
          )}
        </div>
      ) : null}

      <div className="card space-y-2 p-4">
        <h3 className="font-semibold">{T.limitsTitle}</h3>
        <ul className="list-disc space-y-1 ps-5 text-sm opacity-80">
          {T.limits.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>

      <div
        className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2"
        style={{ borderColor: "rgba(128,128,128,0.35)", background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        {notice.text !== "" ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border px-3 py-2 text-sm"
            style={notice.bad ? amberStyle : activeStyle}
          >
            {notice.text}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Btn label={T.btnCopy} icon={ICON_COPY} kind="primary" disabled={summary === ""} onClick={copyResult} />
          <Btn label={T.btnDownload} icon={ICON_DOWNLOAD} kind="secondary" disabled={summary === ""} onClick={downloadResult} />
          {canShare ? <Btn label={T.btnShare} icon={ICON_SHARE} kind="secondary" disabled={summary === ""} onClick={shareResult} /> : null}
          <Btn label={armed ? T.btnResetArmed : T.btnReset} icon={ICON_RESET} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
