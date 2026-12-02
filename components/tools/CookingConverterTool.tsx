"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  ALSO_UNITS,
  GAS_MARKS,
  EXAMPLE_RECIPE,
  INGREDIENTS,
  MAX_RECIPE_CHARS,
  SETTINGS_KEY,
  UNITS,
  buildCupChart,
  buildReferenceRows,
  convertRecipe,
  convertValue,
  cupChartCsv,
  cupChartTsv,
  densityOf,
  findIngredient,
  findUnit,
  formatNumber,
  gasChartTsv,
  kitchenFraction,
  ovenCalc,
  ovenSummaryText,
  parseAmount,
  referenceCsv,
  referenceTsv,
  unitText,
} from "../../lib/cooking-convert-engine";

const ICON_COPY = "M8 8h12v12H8z M4 16V4h12";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M4 21h16";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V3 M7 8l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_SWAP = "M7 4L3 8l4 4 M3 8h14 M17 20l4-4-4-4 M21 16H7";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14";

const btn = "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

const TABS = [
  { id: "convert", name: "Converter" },
  { id: "recipe", name: "Recipe converter" },
  { id: "oven", name: "Oven temperature" },
  { id: "charts", name: "Charts" },
];

const RECIPE_TARGETS = [
  { id: "metric", name: "Metric (g, ml)" },
  { id: "us", name: "US cups and spoons" },
  { id: "ounces", name: "Ounces and pounds" },
];

const OVEN_UNITS = [
  { id: "c", name: "\u00b0C" },
  { id: "f", name: "\u00b0F" },
  { id: "gas", name: "Gas mark" },
];

const AMOUNT_CHIPS = ["1/4", "1/3", "1/2", "2/3", "3/4", "1", "2", "3"];
const OVEN_PRESETS_C = ["150", "160", "170", "180", "190", "200", "220"];
const OVEN_PRESETS_F = ["300", "325", "350", "375", "400", "425", "450"];
const FRACTION_UNITS = ["cup", "tbsp", "tsp"];

const VOLUME_UNITS = UNITS.filter((u) => u.kind === "volume");
const WEIGHT_UNITS = UNITS.filter((u) => u.kind === "weight");
const CUP_CHART = buildCupChart();

type AlsoRow = {
  id: string;
  text: string;
  fraction: string;
};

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

async function copyText(text: string) {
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
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function CookingConverterTool() {
  const [tab, setTab] = useState("convert");
  const [amountText, setAmountText] = useState("1");
  const [fromId, setFromId] = useState("cup");
  const [toId, setToId] = useState("g");
  const [ingredientId, setIngredientId] = useState("flour");
  const [recipeText, setRecipeText] = useState("");
  const [recipeTarget, setRecipeTarget] = useState("metric");
  const [ovenUnit, setOvenUnit] = useState("c");
  const [ovenValue, setOvenValue] = useState("180");
  const [gasMark, setGasMark] = useState("4");
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef(0);

  const amountNum = parseAmount(amountText);
  const amountOk = Number.isFinite(amountNum) && amountNum >= 0;
  const fromDef = findUnit(fromId);
  const toDef = findUnit(toId);
  const ing = findIngredient(ingredientId);
  const density = densityOf(ingredientId);
  const crossKind = fromDef && toDef ? fromDef.kind !== toDef.kind : false;
  const value = amountOk ? convertValue(amountNum, fromId, toId, density) : NaN;
  const fromLabel = fromDef ? unitText(fromDef, amountNum) : fromId;
  const toLabel = toDef ? unitText(toDef, value) : toId;
  const fraction = FRACTION_UNITS.includes(toId) ? kitchenFraction(value) : { text: "", exact: false };
  const resultText = formatNumber(value) + " " + toLabel;
  const ingName = ing ? ing.name : "";
  const sentence =
    amountText.trim() + " " + fromLabel + (crossKind ? " " + ingName : "") + " = " + resultText;

  const alsoRows: AlsoRow[] = amountOk
    ? ALSO_UNITS.map((id) => {
        const def = findUnit(id);
        const v = convertValue(amountNum, fromId, id, density);
        const fr = FRACTION_UNITS.includes(id) ? kitchenFraction(v) : { text: "", exact: false };
        return {
          id,
          text: formatNumber(v) + " " + (def ? unitText(def, v) : id),
          fraction: fr.text === "" ? "" : (fr.exact ? "" : "about ") + fr.text,
        };
      })
    : [];

  const recipe = useMemo(() => convertRecipe(recipeText, recipeTarget), [recipeText, recipeTarget]);
  const notes = useMemo(() => recipe.lines.filter((l) => l.note.length > 0), [recipe]);
  const oven = useMemo(() => ovenCalc(ovenUnit, ovenValue, gasMark), [ovenUnit, ovenValue, gasMark]);
  const refRows = useMemo(() => buildReferenceRows(ingredientId), [ingredientId]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const data = JSON.parse(raw) as {
          tab?: string;
          from?: string;
          to?: string;
          ingredient?: string;
          target?: string;
          ovenUnit?: string;
        };
        const tb = data.tab;
        if (typeof tb === "string" && TABS.some((t) => t.id === tb)) {
          setTab(tb);
        }
        const fr = data.from;
        if (typeof fr === "string" && UNITS.some((u) => u.id === fr)) {
          setFromId(fr);
        }
        const to = data.to;
        if (typeof to === "string" && UNITS.some((u) => u.id === to)) {
          setToId(to);
        }
        const ig = data.ingredient;
        if (typeof ig === "string" && INGREDIENTS.some((i) => i.id === ig)) {
          setIngredientId(ig);
        }
        const tg = data.target;
        if (typeof tg === "string" && RECIPE_TARGETS.some((t) => t.id === tg)) {
          setRecipeTarget(tg);
        }
        const ou = data.ovenUnit;
        if (typeof ou === "string" && OVEN_UNITS.some((u) => u.id === ou)) {
          setOvenUnit(ou);
          if (ou === "f") {
            setOvenValue("350");
          }
        }
      }
    } catch {
      setTab("convert");
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          tab,
          from: fromId,
          to: toId,
          ingredient: ingredientId,
          target: recipeTarget,
          ovenUnit,
        }),
      );
    } catch {
      return undefined;
    }
    return undefined;
  }, [loaded, tab, fromId, toId, ingredientId, recipeTarget, ovenUnit]);

  useEffect(() => {
    setCanShare("share" in navigator);
    return undefined;
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad ?? false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 3500);
  }

  async function copyAndFlash(text: string, okMessage: string) {
    const ok = await copyText(text);
    flash(ok ? okMessage : "Copy failed. Select the text and copy manually.", !ok);
  }

  async function shareText(title: string, text: string) {
    try {
      await navigator.share({ title, text });
    } catch {
      flash("Sharing was cancelled.");
    }
  }

  function swapUnits() {
    setFromId(toId);
    setToId(fromId);
  }

  function chooseOvenUnit(id: string) {
    if (oven.ok) {
      if (id === "c") {
        setOvenValue(String(oven.roundC));
      }
      if (id === "f") {
        setOvenValue(String(oven.roundF));
      }
      if (id === "gas" && oven.gas !== "") {
        setGasMark(oven.gas);
      }
    } else {
      if (id === "c") {
        setOvenValue("180");
      }
      if (id === "f") {
        setOvenValue("350");
      }
    }
    setOvenUnit(id);
  }

  function loadExample() {
    if (tab === "recipe") {
      setRecipeText(EXAMPLE_RECIPE);
      return;
    }
    if (tab === "oven") {
      setOvenUnit("c");
      setOvenValue("180");
      return;
    }
    setAmountText("2 1/4");
    setFromId("cup");
    setToId("g");
    setIngredientId("flour");
    setTab("convert");
  }

  function resetAll() {
    setTab("convert");
    setAmountText("1");
    setFromId("cup");
    setToId("g");
    setIngredientId("flour");
    setRecipeText("");
    setRecipeTarget("metric");
    setOvenUnit("c");
    setOvenValue("180");
    setGasMark("4");
    try {
      window.localStorage.removeItem(SETTINGS_KEY);
    } catch {
      setNotice("");
    }
    flash("Everything was reset.");
  }

  async function pasteRecipe() {
    try {
      const text = await navigator.clipboard.readText();
      setRecipeText(text.length > MAX_RECIPE_CHARS ? text.slice(0, MAX_RECIPE_CHARS) : text);
      flash("Pasted from clipboard.");
    } catch {
      flash("Your browser blocked paste. Click the box and press Ctrl+V (or long-press and Paste).", true);
    }
  }

  function downloadRecipe() {
    if (recipe.output.trim().length === 0) {
      return;
    }
    saveBlob("converted-recipe.txt", new Blob([recipe.output], { type: "text/plain;charset=utf-8" }));
    flash("Downloaded converted-recipe.txt");
  }

  function allUnitsTsv() {
    const lines = alsoRows.map((r) => r.id + "\t" + r.text + (r.fraction === "" ? "" : "\t" + r.fraction));
    return lines.join("\n");
  }

  const pickedPresets = ovenUnit === "f" ? OVEN_PRESETS_F : OVEN_PRESETS_C;
  const deg = "\u00b0";

  return (
    <div className="space-y-6">
      <div className="card space-y-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Converter sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className="chip"
              style={tab === t.id ? activeStyle : borderStyle}
              onClick={() => setTab(t.id)}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {tab !== "charts" ? (
            <button type="button" className={btn} style={borderStyle} onClick={loadExample}>
              <Svg d={ICON_SPARK} />
              Load example
            </button>
          ) : null}
          <button type="button" className={btn} style={borderStyle} onClick={resetAll}>
            <Svg d={ICON_RESET} />
            Reset all
          </button>
        </div>
        <p role="status" aria-live="polite" className={"min-h-5 text-sm " + (noticeBad ? "text-red-600" : "text-green-600")}>
          {notice}
        </p>
      </div>

      {tab === "convert" ? (
        <>
          <div className="card space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="ck-amount" className="mb-1 block font-semibold">
                  Amount
                </label>
                <input
                  id="ck-amount"
                  type="text"
                  autoComplete="off"
                  className="input w-full"
                  value={amountText}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setAmountText(e.target.value)}
                />
                <p className="mt-1 text-xs opacity-70">Examples: 1.5, 1/2, 1 1/2</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {AMOUNT_CHIPS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="chip"
                      aria-pressed={amountText.trim() === c}
                      style={amountText.trim() === c ? activeStyle : borderStyle}
                      onClick={() => setAmountText(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="ck-ingredient" className="mb-1 block font-semibold">
                  Ingredient
                </label>
                <select
                  id="ck-ingredient"
                  className="input w-full"
                  value={ingredientId}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setIngredientId(e.target.value)}
                >
                  {INGREDIENTS.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs opacity-70">
                  Only used when you convert between volume (cups, ml) and weight (grams, ounces).
                </p>
              </div>
              <div>
                <label htmlFor="ck-from" className="mb-1 block font-semibold">
                  From
                </label>
                <select
                  id="ck-from"
                  className="input w-full"
                  value={fromId}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setFromId(e.target.value)}
                >
                  <optgroup label="Volume">
                    {VOLUME_UNITS.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Weight">
                    {WEIGHT_UNITS.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
              <div>
                <label htmlFor="ck-to" className="mb-1 block font-semibold">
                  To
                </label>
                <select
                  id="ck-to"
                  className="input w-full"
                  value={toId}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setToId(e.target.value)}
                >
                  <optgroup label="Volume">
                    {VOLUME_UNITS.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Weight">
                    {WEIGHT_UNITS.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} style={borderStyle} onClick={swapUnits}>
                <Svg d={ICON_SWAP} />
                Swap units
              </button>
            </div>
          </div>

          {!amountOk ? (
            <div className="card" role="alert">
              <p className="text-sm text-red-600">
                Enter an amount as a number or fraction, for example 1.5, 3/4 or 1 1/2.
              </p>
            </div>
          ) : (
            <div className="card space-y-4">
              <div>
                <p className="text-sm opacity-70">Result</p>
                <p className="text-3xl font-bold">{resultText}</p>
                {fraction.text !== "" ? (
                  <p className="text-sm opacity-80">
                    In kitchen fractions: {fraction.exact ? "" : "about "}
                    {fraction.text} {toDef ? toDef.label : ""}
                  </p>
                ) : null}
                <p className="mt-1 text-sm opacity-70">
                  {crossKind
                    ? "Using " + ingName + ": about " + formatNumber(ing ? ing.gPerCup : 0) + " g per US cup."
                    : "This conversion does not depend on the ingredient."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-primary inline-flex items-center gap-2"
                  onClick={() => copyAndFlash(resultText, "Result copied.")}
                >
                  <Svg d={ICON_COPY} />
                  Copy result
                </button>
                <button
                  type="button"
                  className={btn}
                  style={borderStyle}
                  onClick={() => copyAndFlash(sentence, "Sentence copied.")}
                >
                  <Svg d={ICON_COPY} />
                  Copy sentence
                </button>
                <button
                  type="button"
                  className={btn}
                  style={borderStyle}
                  onClick={() => copyAndFlash(allUnitsTsv(), "All units copied.")}
                >
                  <Svg d={ICON_COPY} />
                  Copy all units
                </button>
                {canShare ? (
                  <button
                    type="button"
                    className={btn}
                    style={borderStyle}
                    onClick={() => shareText("Cooking conversion", sentence)}
                  >
                    <Svg d={ICON_SHARE} />
                    Share
                  </button>
                ) : null}
              </div>
            </div>
          )}

          {amountOk ? (
            <div className="card space-y-2">
              <p className="font-semibold">The same amount in other units</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <tbody>
                    {alsoRows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-1 pr-3 font-semibold">{r.text}</td>
                        <td className="py-1 opacity-70">{r.fraction}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {tab === "recipe" ? (
        <div className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="ck-recipe" className="font-semibold">
              Paste your recipe ingredients (one per line)
            </label>
            <span className="text-sm opacity-70">
              {recipeText.length.toLocaleString("en-US")} / {MAX_RECIPE_CHARS.toLocaleString("en-US")}
            </span>
          </div>
          <textarea
            id="ck-recipe"
            className="input w-full font-mono text-sm"
            rows={9}
            maxLength={MAX_RECIPE_CHARS}
            value={recipeText}
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setRecipeText(e.target.value)}
            spellCheck={false}
            placeholder={"2 cups all-purpose flour\n1/2 cup butter\n1 tsp salt"}
          />
          <div>
            <p className="mb-2 font-semibold">Convert to</p>
            <div className="flex flex-wrap gap-2">
              {RECIPE_TARGETS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="chip"
                  aria-pressed={recipeTarget === t.id}
                  style={recipeTarget === t.id ? activeStyle : borderStyle}
                  onClick={() => setRecipeTarget(t.id)}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} style={borderStyle} onClick={pasteRecipe}>
              <Svg d={ICON_PASTE} />
              Paste
            </button>
            <button
              type="button"
              className={btn}
              style={borderStyle}
              onClick={() => setRecipeText("")}
              disabled={recipeText.length === 0}
            >
              <Svg d={ICON_TRASH} />
              Clear
            </button>
          </div>

          <div>
            <p className="mb-1 font-semibold">
              Converted recipe
              {recipeText.trim().length > 0
                ? " - " + String(recipe.recognised) + " line(s) converted, " + String(recipe.skipped) + " left unchanged"
                : ""}
            </p>
            <textarea
              readOnly
              className="input w-full font-mono text-sm"
              rows={9}
              value={recipe.output}
              aria-label="Converted recipe"
              placeholder="The converted recipe appears here."
            />
            {recipe.truncated ? (
              <p className="mt-1 text-xs text-amber-600">Only the first 300 lines are converted.</p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary inline-flex items-center gap-2"
              onClick={() => copyAndFlash(recipe.output, "Converted recipe copied.")}
              disabled={recipe.output.trim().length === 0}
            >
              <Svg d={ICON_COPY} />
              Copy converted recipe
            </button>
            <button
              type="button"
              className={btn}
              style={borderStyle}
              onClick={downloadRecipe}
              disabled={recipe.output.trim().length === 0}
            >
              <Svg d={ICON_DOWNLOAD} />
              .txt
            </button>
            {canShare ? (
              <button
                type="button"
                className={btn}
                style={borderStyle}
                onClick={() => shareText("Converted recipe", recipe.output)}
                disabled={recipe.output.trim().length === 0}
              >
                <Svg d={ICON_SHARE} />
                Share
              </button>
            ) : null}
          </div>
          {notes.length > 0 ? (
            <div className="rounded-lg border p-3 text-sm" style={borderStyle}>
              <p className="mb-1 font-semibold">Things to check</p>
              <ul className="list-disc space-y-1 pl-5">
                {notes.slice(0, 30).map((l, i) => (
                  <li key={String(i) + l.text}>
                    {l.text} - {l.note}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="text-xs opacity-70">
            Lines without a recognised amount and unit (like 2 large eggs) are kept as they are. Ranges like 1-2 cups are
            not converted.
          </p>
        </div>
      ) : null}

      {tab === "oven" ? (
        <div className="space-y-6">
          <div className="card space-y-4">
            <div>
              <p className="mb-2 font-semibold">I have a temperature in</p>
              <div className="flex flex-wrap gap-2">
                {OVEN_UNITS.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    className="chip"
                    aria-pressed={ovenUnit === u.id}
                    style={ovenUnit === u.id ? activeStyle : borderStyle}
                    onClick={() => chooseOvenUnit(u.id)}
                  >
                    {u.name}
                  </button>
                ))}
              </div>
            </div>
            {ovenUnit === "gas" ? (
              <div>
                <label htmlFor="ck-gas" className="mb-1 block font-semibold">
                  Gas mark
                </label>
                <select
                  id="ck-gas"
                  className="input w-full md:w-60"
                  value={gasMark}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setGasMark(e.target.value)}
                >
                  {GAS_MARKS.map((g) => (
                    <option key={g.mark} value={g.mark}>
                      Gas mark {g.mark}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="ck-oven" className="mb-1 block font-semibold">
                  Temperature ({ovenUnit === "f" ? deg + "F" : deg + "C"})
                </label>
                <input
                  id="ck-oven"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  className="input w-full md:w-60"
                  value={ovenValue}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setOvenValue(e.target.value)}
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {pickedPresets.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className="chip"
                      aria-pressed={ovenValue === p}
                      style={ovenValue === p ? activeStyle : borderStyle}
                      onClick={() => setOvenValue(p)}
                    >
                      {p}
                      {deg}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {!oven.ok ? (
            <div className="card" role="alert">
              <p className="text-sm text-red-600">{oven.error}</p>
            </div>
          ) : (
            <div className="card space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border p-3" style={borderStyle}>
                  <p className="text-xs opacity-70">Celsius</p>
                  <p className="text-xl font-bold">
                    {formatNumber(oven.c)}
                    {deg}C
                  </p>
                  <p className="text-xs opacity-70">
                    Set to {oven.roundC}
                    {deg}C
                  </p>
                </div>
                <div className="rounded-lg border p-3" style={borderStyle}>
                  <p className="text-xs opacity-70">Fahrenheit</p>
                  <p className="text-xl font-bold">
                    {formatNumber(oven.f)}
                    {deg}F
                  </p>
                  <p className="text-xs opacity-70">
                    Set to {oven.roundF}
                    {deg}F
                  </p>
                </div>
                <div className="rounded-lg border p-3" style={borderStyle}>
                  <p className="text-xs opacity-70">Fan (convection) oven</p>
                  <p className="text-xl font-bold">
                    {oven.fanC}
                    {deg}C
                  </p>
                  <p className="text-xs opacity-70">
                    {oven.fanF}
                    {deg}F
                  </p>
                </div>
                <div className="rounded-lg border p-3" style={borderStyle}>
                  <p className="text-xs opacity-70">Gas mark</p>
                  <p className="text-xl font-bold">{oven.gas === "" ? "n/a" : oven.gas}</p>
                  <p className="text-xs opacity-70">
                    {oven.gas === "" ? "Outside the gas range" : oven.gasExact ? "Exact match" : "Nearest mark"}
                  </p>
                </div>
              </div>
              <p className="text-sm opacity-80">{oven.usage}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-primary inline-flex items-center gap-2"
                  onClick={() => copyAndFlash(ovenSummaryText(oven), "Oven summary copied.")}
                >
                  <Svg d={ICON_COPY} />
                  Copy summary
                </button>
                {canShare ? (
                  <button
                    type="button"
                    className={btn}
                    style={borderStyle}
                    onClick={() => shareText("Oven temperature", ovenSummaryText(oven))}
                  >
                    <Svg d={ICON_SHARE} />
                    Share
                  </button>
                ) : null}
              </div>
            </div>
          )}

          <div className="card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">Gas mark chart</p>
              <button
                type="button"
                className={btn}
                style={borderStyle}
                onClick={() => copyAndFlash(gasChartTsv(), "Gas mark chart copied.")}
              >
                <Svg d={ICON_COPY} />
                Copy chart
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="py-1 pr-3">Gas mark</th>
                    <th className="py-1 pr-3">{deg}C</th>
                    <th className="py-1 pr-3">{deg}F</th>
                    <th className="py-1" />
                  </tr>
                </thead>
                <tbody>
                  {GAS_MARKS.map((g) => (
                    <tr key={g.mark}>
                      <td className="py-1 pr-3">{g.mark}</td>
                      <td className="py-1 pr-3">{g.c}</td>
                      <td className="py-1 pr-3">{g.f}</td>
                      <td className="py-1">
                        <button
                          type="button"
                          className="btn-ghost text-sm"
                          onClick={() => {
                            setOvenUnit("gas");
                            setGasMark(g.mark);
                          }}
                        >
                          Use
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs opacity-70">
              Fan ovens usually need about 20{deg}C (25{deg}F) less. Ovens differ, so check your food and use an oven
              thermometer if results look off.
            </p>
          </div>
        </div>
      ) : null}

      {tab === "charts" ? (
        <div className="space-y-6">
          <div className="card space-y-3">
            <div>
              <label htmlFor="ck-chart-ing" className="mb-1 block font-semibold">
                Ingredient
              </label>
              <select
                id="ck-chart-ing"
                className="input w-full md:w-80"
                value={ingredientId}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => setIngredientId(e.target.value)}
              >
                {INGREDIENTS.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="py-1 pr-3">Amount</th>
                    <th className="py-1 pr-3">Grams</th>
                    <th className="py-1 pr-3">Ounces</th>
                    <th className="py-1">Milliliters</th>
                  </tr>
                </thead>
                <tbody>
                  {refRows.map((r) => (
                    <tr key={r.label}>
                      <td className="py-1 pr-3">{r.label}</td>
                      <td className="py-1 pr-3">{formatNumber(r.grams)}</td>
                      <td className="py-1 pr-3">{formatNumber(r.ounces)}</td>
                      <td className="py-1">{formatNumber(r.ml)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary inline-flex items-center gap-2"
                onClick={() => copyAndFlash(referenceTsv(refRows), "Table copied. Paste it into a spreadsheet.")}
              >
                <Svg d={ICON_COPY} />
                Copy table
              </button>
              <button
                type="button"
                className={btn}
                style={borderStyle}
                onClick={() => {
                  saveBlob(
                    "cooking-reference-" + ingredientId + ".csv",
                    new Blob(["\uFEFF" + referenceCsv(refRows)], { type: "text/csv;charset=utf-8" }),
                  );
                  flash("Downloaded the CSV file.");
                }}
              >
                <Svg d={ICON_DOWNLOAD} />
                CSV
              </button>
            </div>
          </div>

          <div className="card space-y-3">
            <p className="font-semibold">One cup of common ingredients</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="py-1 pr-3">Ingredient</th>
                    <th className="py-1 pr-3">1 cup (g)</th>
                    <th className="py-1 pr-3">1 cup (oz)</th>
                    <th className="py-1 pr-3">1 tbsp (g)</th>
                    <th className="py-1">1 tsp (g)</th>
                  </tr>
                </thead>
                <tbody>
                  {CUP_CHART.map((r) => (
                    <tr key={r.id} style={r.id === ingredientId ? { fontWeight: 700 } : undefined}>
                      <td className="py-1 pr-3">{r.name}</td>
                      <td className="py-1 pr-3">{formatNumber(r.cupG)}</td>
                      <td className="py-1 pr-3">{formatNumber(r.cupOz)}</td>
                      <td className="py-1 pr-3">{formatNumber(r.tbspG)}</td>
                      <td className="py-1">{formatNumber(r.tspG)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary inline-flex items-center gap-2"
                onClick={() => copyAndFlash(cupChartTsv(CUP_CHART), "Chart copied. Paste it into a spreadsheet.")}
              >
                <Svg d={ICON_COPY} />
                Copy chart
              </button>
              <button
                type="button"
                className={btn}
                style={borderStyle}
                onClick={() => {
                  saveBlob(
                    "cups-to-grams-chart.csv",
                    new Blob(["\uFEFF" + cupChartCsv(CUP_CHART)], { type: "text/csv;charset=utf-8" }),
                  );
                  flash("Downloaded cups-to-grams-chart.csv");
                }}
              >
                <Svg d={ICON_DOWNLOAD} />
                CSV
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <p className="text-sm opacity-70">
        Everything runs in your browser. Nothing is uploaded. Gram values are typical averages: how you scoop flour or
        pack sugar changes the real weight, so for baking a kitchen scale is always more accurate than cups.
      </p>
    </div>
  );
}
