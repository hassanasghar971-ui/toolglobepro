export interface Settings {
  angle: string;
  digits: number;
  keyboard: boolean;
}

export interface HistoryItem {
  expr: string;
  result: string;
}

export interface Outcome {
  ok: boolean;
  value: number;
  error: string;
}

interface Token {
  kind: string;
  text: string;
  value: number;
}

export const SETTINGS_KEY = "tgp-scientific-calc-settings";
export const HISTORY_KEY = "tgp-scientific-calc-history";
export const MAX_EXPR_LENGTH = 2000;
export const MAX_HISTORY = 100;
export const DIGIT_CHOICES = [6, 8, 10, 12, 15];

const MAX_DEPTH = 150;

export const DEFAULT_SETTINGS: Settings = {
  angle: "deg",
  digits: 12,
  keyboard: false,
};

export const EMPTY_OUTCOME: Outcome = { ok: false, value: 0, error: "" };

export const CHAIN_KEYS = ["+", "-", "×", "÷", "*", "/", "^", "^2", "!", "%"];

export const EXAMPLES = [
  "(2+3)*4^2/8",
  "sin(30)+cos(60)",
  "sqrt(144)+5!",
  "ncr(10,3)*2",
  "ln(e^3)",
];

const END: Token = { kind: "end", text: "", value: 0 };

const OPS: { [key: string]: string } = {
  "+": "+",
  "-": "-",
  "−": "-",
  "–": "-",
  "*": "*",
  "×": "*",
  "·": "*",
  "/": "/",
  "÷": "/",
  "^": "^",
  "!": "!",
  "%": "%",
  "²": "sq",
  "³": "cube",
  "(": "(",
  ")": ")",
  ",": ",",
};

const ARITY: { [key: string]: number } = {
  sin: 1,
  cos: 1,
  tan: 1,
  asin: 1,
  acos: 1,
  atan: 1,
  sinh: 1,
  cosh: 1,
  tanh: 1,
  ln: 1,
  log: 1,
  sqrt: 1,
  cbrt: 1,
  abs: 1,
  floor: 1,
  ceil: 1,
  round: 1,
  exp: 1,
  fact: 1,
  todeg: 1,
  torad: 1,
  logb: 2,
  pow: 2,
  mod: 2,
  npr: 2,
  ncr: 2,
  gcd: 2,
  lcm: 2,
  min: 0,
  max: 0,
};

function isDigit(c: string): boolean {
  return c.length === 1 && c >= "0" && c <= "9";
}

function isLetter(c: string): boolean {
  return c.length === 1 && /[a-zA-Z]/.test(c);
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text.charAt(i);
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if ("0123456789.".includes(ch)) {
      let j = i;
      let dots = 0;
      while (j < text.length && "0123456789.".includes(text.charAt(j))) {
        if (text.charAt(j) === ".") {
          dots += 1;
        }
        j += 1;
      }
      if (dots > 1) {
        throw new Error("A number has more than one decimal point.");
      }
      if (text.slice(i, j) === ".") {
        throw new Error("A lone decimal point is not a number.");
      }
      const marker = text.charAt(j);
      if (marker === "e" ? true : marker === "E") {
        let k = j + 1;
        const sign = text.charAt(k);
        if (sign === "+" ? true : sign === "-") {
          k += 1;
        }
        if (isDigit(text.charAt(k))) {
          while (isDigit(text.charAt(k))) {
            k += 1;
          }
          j = k;
        }
      }
      const piece = text.slice(i, j);
      tokens.push({ kind: "num", text: piece, value: Number(piece) });
      i = j;
      continue;
    }
    if (isLetter(ch)) {
      let j = i;
      while (j < text.length && isLetter(text.charAt(j))) {
        j += 1;
      }
      tokens.push({ kind: "name", text: text.slice(i, j).toLowerCase(), value: 0 });
      i = j;
      continue;
    }
    if (ch === "π") {
      tokens.push({ kind: "name", text: "pi", value: 0 });
      i += 1;
      continue;
    }
    if (ch === "τ") {
      tokens.push({ kind: "name", text: "tau", value: 0 });
      i += 1;
      continue;
    }
    if (ch === "√") {
      tokens.push({ kind: "name", text: "sqrt", value: 0 });
      i += 1;
      continue;
    }
    if (ch === "*" && text.charAt(i + 1) === "*") {
      tokens.push({ kind: "op", text: "^", value: 0 });
      i += 2;
      continue;
    }
    const op = OPS[ch];
    if (op !== undefined) {
      tokens.push({ kind: "op", text: op, value: 0 });
      i += 1;
      continue;
    }
    throw new Error('Unexpected "' + ch + '".');
  }
  return tokens;
}

function reduce(value: number, period: number): number {
  return ((value % period) + period) % period;
}

function tidy(value: number): number {
  return Math.abs(value) < 1e-15 ? 0 : value;
}

function sinOf(x: number, radians: boolean): number {
  if (radians) {
    return Math.sin(x);
  }
  const r = reduce(x, 360);
  if (r === 0) return 0;
  if (r === 180) return 0;
  if (r === 90) return 1;
  if (r === 270) return -1;
  return Math.sin((r * Math.PI) / 180);
}

function cosOf(x: number, radians: boolean): number {
  if (radians) {
    return Math.cos(x);
  }
  const r = reduce(x, 360);
  if (r === 0) return 1;
  if (r === 180) return -1;
  if (r === 90) return 0;
  if (r === 270) return 0;
  return Math.cos((r * Math.PI) / 180);
}

function tanOf(x: number, radians: boolean): number {
  if (radians) {
    if (Math.abs(Math.cos(x)) < 1e-12) {
      throw new Error("Tangent is undefined at that angle.");
    }
    return Math.tan(x);
  }
  const r = reduce(x, 180);
  if (r === 90) {
    throw new Error("Tangent is undefined at that angle.");
  }
  if (r === 0) return 0;
  return Math.tan((r * Math.PI) / 180);
}

function requireWhole(x: number, label: string): void {
  if (!Number.isSafeInteger(x)) {
    throw new Error(label + " must be a whole number.");
  }
}

function factorial(x: number): number {
  requireWhole(x, "Factorial");
  if (x < 0) {
    throw new Error("Factorial is not defined for negative numbers.");
  }
  if (x > 170) {
    throw new Error("Factorials above 170! are too large for this calculator.");
  }
  let result = 1;
  for (let i = 2; i <= x; i += 1) {
    result = result * i;
  }
  return result;
}

function choose(n: number, r: number, ordered: boolean): number {
  requireWhole(n, "n");
  requireWhole(r, "r");
  if (n < 0) {
    throw new Error("n cannot be negative.");
  }
  if (r < 0) {
    throw new Error("r cannot be negative.");
  }
  if (r > n) {
    throw new Error("r cannot be bigger than n.");
  }
  if (n > 100000) {
    throw new Error("n is limited to 100,000 here.");
  }
  const steps = ordered ? r : Math.min(r, n - r);
  let result = 1;
  for (let i = 0; i < steps; i += 1) {
    result = ordered ? result * (n - i) : (result * (n - i)) / (i + 1);
  }
  return ordered ? result : Math.round(result);
}

function gcdOf(a: number, b: number): number {
  let p = Math.abs(a);
  let q = Math.abs(b);
  while (q !== 0) {
    const t = p % q;
    p = q;
    q = t;
  }
  return p;
}

function power(base: number, exponent: number): number {
  if (base === 0 && exponent < 0) {
    throw new Error("Cannot divide by zero.");
  }
  const result = Math.pow(base, exponent);
  if (Number.isNaN(result)) {
    throw new Error("That power has no real answer. For roots of negative numbers try cbrt().");
  }
  return result;
}

function applyFunction(name: string, a: number[], radians: boolean): number {
  const x = a[0] ?? 0;
  const y = a[1] ?? 0;
  if (name === "sin") return tidy(sinOf(x, radians));
  if (name === "cos") return tidy(cosOf(x, radians));
  if (name === "tan") return tidy(tanOf(x, radians));
  if (name === "asin" || name === "acos") {
    if (x > 1 ? true : x < -1) {
      throw new Error("asin and acos only accept numbers from -1 to 1.");
    }
    const out = name === "asin" ? Math.asin(x) : Math.acos(x);
    return radians ? out : (out * 180) / Math.PI;
  }
  if (name === "atan") {
    const out = Math.atan(x);
    return radians ? out : (out * 180) / Math.PI;
  }
  if (name === "sinh") return Math.sinh(x);
  if (name === "cosh") return Math.cosh(x);
  if (name === "tanh") return Math.tanh(x);
  if (name === "ln") {
    if (x <= 0) throw new Error("ln needs a number above 0.");
    return Math.log(x);
  }
  if (name === "log") {
    if (x <= 0) throw new Error("log needs a number above 0.");
    return Math.log10(x);
  }
  if (name === "logb") {
    if (x <= 0) throw new Error("logb needs a first number above 0.");
    if (y <= 0) throw new Error("logb needs a base above 0.");
    if (y === 1) throw new Error("The base of a logarithm cannot be 1.");
    return Math.log(x) / Math.log(y);
  }
  if (name === "sqrt") {
    if (x < 0) throw new Error("The square root of a negative number is not a real number.");
    return Math.sqrt(x);
  }
  if (name === "cbrt") return Math.cbrt(x);
  if (name === "abs") return Math.abs(x);
  if (name === "floor") return Math.floor(x);
  if (name === "ceil") return Math.ceil(x);
  if (name === "round") return x < 0 ? -Math.round(-x) : Math.round(x);
  if (name === "exp") return Math.exp(x);
  if (name === "fact") return factorial(x);
  if (name === "todeg") return (x * 180) / Math.PI;
  if (name === "torad") return (x * Math.PI) / 180;
  if (name === "pow") return power(x, y);
  if (name === "mod") {
    if (y === 0) throw new Error("Cannot divide by zero.");
    return ((x % y) + y) % y;
  }
  if (name === "min") return Math.min(...a);
  if (name === "max") return Math.max(...a);
  if (name === "npr") return choose(x, y, true);
  if (name === "ncr") return choose(x, y, false);
  if (name === "gcd") {
    requireWhole(x, "gcd");
    requireWhole(y, "gcd");
    return gcdOf(x, y);
  }
  if (name === "lcm") {
    requireWhole(x, "lcm");
    requireWhole(y, "lcm");
    if (x === 0) return 0;
    if (y === 0) return 0;
    return Math.abs((x / gcdOf(x, y)) * y);
  }
  throw new Error('"' + name + '" is not a function I know.');
}

function run(tokens: Token[], radians: boolean, ans: number): number {
  let pos = 0;
  let depth = 0;

  function peek(): Token {
    return tokens[pos] ?? END;
  }

  function isOp(t: Token, text: string): boolean {
    return t.kind === "op" && t.text === text;
  }

  function startsOperand(t: Token): boolean {
    if (t.kind === "num") return true;
    if (t.kind === "name") return true;
    return isOp(t, "(");
  }

  function expectClose(): void {
    if (!isOp(peek(), ")")) {
      throw new Error("A bracket is not closed. Add a closing ).");
    }
    pos += 1;
  }

  function parseExpr(): number {
    let left = parseTerm();
    for (;;) {
      const t = peek();
      if (isOp(t, "+")) {
        pos += 1;
        left = left + parseTerm();
      } else if (isOp(t, "-")) {
        pos += 1;
        left = left - parseTerm();
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    for (;;) {
      const t = peek();
      if (isOp(t, "*")) {
        pos += 1;
        left = left * parseUnary();
      } else if (isOp(t, "/")) {
        pos += 1;
        const divisor = parseUnary();
        if (divisor === 0) {
          throw new Error("Cannot divide by zero.");
        }
        left = left / divisor;
      } else if (startsOperand(t)) {
        if (t.kind === "num") {
          const prev = tokens[pos - 1] ?? END;
          if (prev.kind === "num") {
            throw new Error("Put an operator between the two numbers.");
          }
        }
        left = left * parseUnary();
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): number {
    depth += 1;
    if (depth > MAX_DEPTH) {
      throw new Error("That is nested too deeply.");
    }
    const t = peek();
    let result = 0;
    if (isOp(t, "-")) {
      pos += 1;
      result = -parseUnary();
    } else if (isOp(t, "+")) {
      pos += 1;
      result = parseUnary();
    } else {
      result = parsePower();
    }
    depth -= 1;
    return result;
  }

  function parsePower(): number {
    const base = parsePostfix();
    if (isOp(peek(), "^")) {
      pos += 1;
      const exponent = parseUnary();
      return power(base, exponent);
    }
    return base;
  }

  function parsePostfix(): number {
    let value = parsePrimary();
    for (;;) {
      const t = peek();
      if (isOp(t, "!")) {
        pos += 1;
        value = factorial(value);
      } else if (isOp(t, "%")) {
        pos += 1;
        value = value / 100;
      } else if (isOp(t, "sq")) {
        pos += 1;
        value = value * value;
      } else if (isOp(t, "cube")) {
        pos += 1;
        value = value * value * value;
      } else {
        break;
      }
    }
    return value;
  }

  function parseArgs(name: string, count: number): number[] {
    const args: number[] = [];
    if (isOp(peek(), "(")) {
      pos += 1;
      if (isOp(peek(), ")")) {
        throw new Error(name + " needs a number inside the brackets.");
      }
      for (;;) {
        args.push(parseExpr());
        if (isOp(peek(), ",")) {
          pos += 1;
          continue;
        }
        break;
      }
      expectClose();
    } else {
      args.push(parsePostfix());
    }
    if (count > 0 && args.length !== count) {
      throw new Error(name + " needs " + count + (count === 1 ? " number." : " numbers, separated by commas."));
    }
    return args;
  }

  function parseName(name: string): number {
    if (name === "pi") return Math.PI;
    if (name === "e") return Math.E;
    if (name === "tau") return 2 * Math.PI;
    if (name === "phi") return (1 + Math.sqrt(5)) / 2;
    if (name === "ans") return ans;
    if (!Object.prototype.hasOwnProperty.call(ARITY, name)) {
      throw new Error('"' + name + '" is not a function or constant I know.');
    }
    const count = ARITY[name] ?? 1;
    const args = parseArgs(name, count);
    return applyFunction(name, args, radians);
  }

  function parsePrimary(): number {
    const t = peek();
    if (t.kind === "num") {
      pos += 1;
      return t.value;
    }
    if (isOp(t, "(")) {
      pos += 1;
      const inner = parseExpr();
      expectClose();
      return inner;
    }
    if (t.kind === "name") {
      pos += 1;
      return parseName(t.text);
    }
    if (t.kind === "end") {
      throw new Error("The calculation ends too early. Check for a missing number or bracket.");
    }
    throw new Error('Unexpected "' + t.text + '".');
  }

  const total = parseExpr();
  if (pos < tokens.length) {
    const extra = peek();
    if (isOp(extra, ")")) {
      throw new Error("There is a closing ) without an opening (.");
    }
    throw new Error('Unexpected "' + extra.text + '".');
  }
  return total;
}

export function evaluate(text: string, angle: string, ans: number): Outcome {
  try {
    if (text.length > MAX_EXPR_LENGTH) {
      throw new Error("That is too long. The limit is " + MAX_EXPR_LENGTH + " characters.");
    }
    const tokens = tokenize(text.replace(/=+\s*$/, ""));
    if (tokens.length === 0) {
      throw new Error("Type a calculation first.");
    }
    const value = run(tokens, angle === "rad", ans);
    if (!Number.isFinite(value)) {
      throw new Error("The result is too large to show.");
    }
    return { ok: true, value, error: "" };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong.";
    return { ok: false, value: 0, error: message };
  }
}

export function formatNumber(value: number, digits: number): string {
  const rounded = Number(value.toPrecision(digits));
  if (rounded === 0) {
    return "0";
  }
  const size = Math.abs(rounded);
  const big = size >= 1e15;
  const tiny = size < 1e-6;
  if (big ? true : tiny) {
    return rounded.toExponential().replace("e+", "e");
  }
  return String(rounded);
}

export function historyToText(items: HistoryItem[]): string {
  const lines = items.map((item) => item.expr + " = " + item.result);
  return "ToolGlobe Pro calculator history\n\n" + lines.join("\n") + "\n";
}

function csvCell(text: string, guard: boolean): string {
  const first = text.charAt(0);
  const risky = guard && first !== "" && "=+-@".includes(first);
  const safe = risky ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export function buildCsv(items: HistoryItem[]): string {
  const rows = items.map((item) => csvCell(item.expr, true) + "," + csvCell(item.result, false));
  return ["expression,result"].concat(rows).join("\r\n") + "\r\n";
}

export function cleanSettings(raw: unknown): Settings {
  if (raw === null) {
    return DEFAULT_SETTINGS;
  }
  if (typeof raw !== "object") {
    return DEFAULT_SETTINGS;
  }
  const obj = raw as { [key: string]: unknown };
  const digitsRaw = typeof obj.digits === "number" ? obj.digits : 12;
  return {
    angle: obj.angle === "rad" ? "rad" : "deg",
    digits: DIGIT_CHOICES.includes(digitsRaw) ? digitsRaw : 12,
    keyboard: obj.keyboard === true,
  };
}

export function cleanHistory(raw: unknown): HistoryItem[] {
  const out: HistoryItem[] = [];
  if (!Array.isArray(raw)) {
    return out;
  }
  for (const item of raw) {
    if (item === null) continue;
    if (typeof item !== "object") continue;
    const obj = item as { [key: string]: unknown };
    if (typeof obj.expr === "string" && typeof obj.result === "string") {
      out.push({
        expr: obj.expr.slice(0, MAX_EXPR_LENGTH),
        result: obj.result.slice(0, 60),
      });
    }
  }
  return out.slice(0, MAX_HISTORY);
}
