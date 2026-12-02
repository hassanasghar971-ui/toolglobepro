export const SETTINGS_KEY = "tgp-compound-settings";
export const MAX_MONTHS = 1200;
export const MAX_MONEY = 1000000000000;
export const TABLE_PREVIEW_ROWS = 12;

export const CURRENCIES = [
  { code: "USD", name: "US Dollar (USD)" },
  { code: "EUR", name: "Euro (EUR)" },
  { code: "GBP", name: "British Pound (GBP)" },
  { code: "CAD", name: "Canadian Dollar (CAD)" },
  { code: "AUD", name: "Australian Dollar (AUD)" },
  { code: "INR", name: "Indian Rupee (INR)" },
  { code: "PKR", name: "Pakistani Rupee (PKR)" },
  { code: "AED", name: "UAE Dirham (AED)" },
  { code: "NONE", name: "No currency symbol" },
] as const;

export const COMPOUNDING = [
  { id: 1, name: "Annually (1 per year)" },
  { id: 2, name: "Semi-annually (2 per year)" },
  { id: 4, name: "Quarterly (4 per year)" },
  { id: 12, name: "Monthly (12 per year)" },
  { id: 52, name: "Weekly (52 per year)" },
  { id: 365, name: "Daily (365 per year)" },
] as const;

export const CHART = { w: 600, h: 220, left: 56, right: 16, top: 16, bottom: 28 };

export type Fields = {
  principal: string;
  contribution: string;
  rate: string;
  years: string;
  months: string;
  growth: string;
  inflation: string;
  compounding: number;
  step: number;
  atStart: boolean;
};

export const DEFAULT_FIELDS: Fields = {
  principal: "10000",
  contribution: "200",
  rate: "7",
  years: "20",
  months: "0",
  growth: "0",
  inflation: "0",
  compounding: 12,
  step: 1,
  atStart: false,
};

export const EXAMPLE_FIELDS: Fields = {
  principal: "15000",
  contribution: "300",
  rate: "6.5",
  years: "25",
  months: "0",
  growth: "3",
  inflation: "2.5",
  compounding: 12,
  step: 1,
  atStart: false,
};

export type SimInput = {
  principal: number;
  contribution: number;
  contributionStep: number;
  atStart: boolean;
  ratePercent: number;
  compounding: number;
  growthPercent: number;
  inflationPercent: number;
  totalMonths: number;
};

export type YearRow = {
  label: string;
  months: number;
  startBalance: number;
  deposits: number;
  interest: number;
  endBalance: number;
  totalDeposits: number;
  totalInterest: number;
  realBalance: number;
};

export type SimResult = {
  rows: YearRow[];
  finalBalance: number;
  totalContributed: number;
  depositsOnly: number;
  totalInterest: number;
  realValue: number;
  effectiveRate: number;
  doublingYears: number;
  months: number;
  finite: boolean;
};

export type Parsed = {
  ok: boolean;
  errors: string[];
  input: SimInput;
};

export function parseNum(text: string) {
  let s = text.trim().replace(/[\s\u00a0']/g, "");
  if (s.length === 0) {
    return NaN;
  }
  const hasComma = s.includes(",");
  const hasDot = s.includes(".");
  if (hasComma && hasDot) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  } else if (hasComma) {
    if (/^\d{1,3}(,\d{3})+$/.test(s)) {
      s = s.replace(/,/g, "");
    } else {
      s = s.replace(",", ".");
    }
  }
  if (!/^-?\d*\.?\d*$/.test(s)) {
    return NaN;
  }
  if (s.length === 0) {
    return NaN;
  }
  return Number(s);
}

function readNum(text: string, label: string, min: number, max: number, errors: string[]) {
  if (text.trim().length === 0) {
    return 0;
  }
  const n = parseNum(text);
  if (Number.isNaN(n)) {
    errors.push(label + " is not a valid number.");
    return 0;
  }
  if (!(n >= min && n <= max)) {
    errors.push(
      label + " must be between " + min.toLocaleString("en-US") + " and " + max.toLocaleString("en-US") + ".",
    );
    return 0;
  }
  return n;
}

export function parseFields(f: Fields): Parsed {
  const errors: string[] = [];
  const principal = readNum(f.principal, "Starting amount", 0, MAX_MONEY, errors);
  const contribution = readNum(f.contribution, "Regular deposit", 0, MAX_MONEY, errors);
  const rate = readNum(f.rate, "Interest rate", 0, 100, errors);
  const years = readNum(f.years, "Years", 0, 100, errors);
  const extraMonths = readNum(f.months, "Months", 0, 1200, errors);
  const growth = readNum(f.growth, "Yearly deposit increase", 0, 100, errors);
  const inflation = readNum(f.inflation, "Inflation", 0, 50, errors);
  const totalMonths = Math.round(years * 12) + Math.round(extraMonths);
  if (errors.length === 0) {
    if (totalMonths < 1) {
      errors.push("Enter a time period of at least 1 month.");
    }
    if (totalMonths > MAX_MONTHS) {
      errors.push("The maximum time period is 100 years.");
    }
    if (principal <= 0 && contribution <= 0) {
      errors.push("Enter a starting amount or a regular deposit.");
    }
  }
  const input: SimInput = {
    principal,
    contribution,
    contributionStep: f.step,
    atStart: f.atStart,
    ratePercent: rate,
    compounding: f.compounding,
    growthPercent: growth,
    inflationPercent: inflation,
    totalMonths: Math.min(Math.max(totalMonths, 0), MAX_MONTHS),
  };
  return { ok: errors.length === 0, errors, input };
}

export function simulate(inp: SimInput, stopAt?: number): SimResult {
  const rate = inp.ratePercent / 100;
  const n = inp.compounding;
  const monthlyGrowth = Math.pow(1 + rate / n, n / 12);
  const infl = inp.inflationPercent / 100;
  const raise = 1 + inp.growthPercent / 100;
  const target = stopAt ?? 0;
  const rows: YearRow[] = [];
  let balance = inp.principal;
  let deposits = 0;
  let periodStart = balance;
  let periodDeposits = 0;
  let periodInterest = 0;
  let prevMonths = 0;
  let months = 0;
  let realBalance = balance;

  for (let m = 1; m <= inp.totalMonths; m += 1) {
    const amount = inp.contribution * Math.pow(raise, Math.floor((m - 1) / 12));
    if (inp.atStart && (m - 1) % inp.contributionStep === 0) {
      balance += amount;
      deposits += amount;
      periodDeposits += amount;
    }
    const grown = balance * monthlyGrowth;
    periodInterest += grown - balance;
    balance = grown;
    if (!inp.atStart && m % inp.contributionStep === 0) {
      balance += amount;
      deposits += amount;
      periodDeposits += amount;
    }
    months = m;
    const reached = target > 0 && balance >= target;
    if (m % 12 === 0 || m === inp.totalMonths || reached) {
      realBalance = balance / Math.pow(1 + infl, m / 12);
      rows.push({
        label: String(Math.ceil(m / 12)),
        months: m - prevMonths,
        startBalance: periodStart,
        deposits: periodDeposits,
        interest: periodInterest,
        endBalance: balance,
        totalDeposits: inp.principal + deposits,
        totalInterest: balance - inp.principal - deposits,
        realBalance,
      });
      prevMonths = m;
      periodStart = balance;
      periodDeposits = 0;
      periodInterest = 0;
    }
    if (reached) {
      break;
    }
  }

  const totalContributed = inp.principal + deposits;
  const ea = Math.pow(1 + rate / n, n) - 1;
  return {
    rows,
    finalBalance: balance,
    totalContributed,
    depositsOnly: deposits,
    totalInterest: balance - totalContributed,
    realValue: realBalance,
    effectiveRate: ea * 100,
    doublingYears: ea > 0 ? Math.log(2) / Math.log(1 + ea) : 0,
    months,
    finite: Number.isFinite(balance),
  };
}

export function monthsToGoal(inp: SimInput, target: number) {
  if (inp.principal >= target) {
    return { reached: true, months: 0, balance: inp.principal };
  }
  const res = simulate({ ...inp, totalMonths: MAX_MONTHS }, target);
  return { reached: res.finalBalance >= target, months: res.months, balance: res.finalBalance };
}

export function compareCompounding(inp: SimInput) {
  return COMPOUNDING.map((c) => {
    const res = simulate({ ...inp, compounding: c.id });
    return { id: c.id, name: c.name, finalBalance: res.finalBalance, interest: res.totalInterest };
  });
}

export function moneyFormatter(code: string): (n: number) => string {
  try {
    if (code === "NONE") {
      const plain = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return (n: number) => plain.format(n);
    }
    const nf = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return (n: number) => nf.format(n);
  } catch {
    return (n: number) => n.toFixed(2);
  }
}

export function compactNumber(n: number) {
  try {
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  } catch {
    return String(Math.round(n));
  }
}

export function formatDuration(totalMonths: number) {
  const y = Math.floor(totalMonths / 12);
  const m = totalMonths - y * 12;
  const parts: string[] = [];
  if (y > 0) {
    parts.push(String(y) + (y === 1 ? " year" : " years"));
  }
  if (m > 0) {
    parts.push(String(m) + (m === 1 ? " month" : " months"));
  }
  return parts.length > 0 ? parts.join(" ") : "0 months";
}

export function chartPaths(rows: YearRow[], principal: number, totalMonths: number) {
  const span = totalMonths > 0 ? totalMonths : 1;
  let max = principal;
  for (const r of rows) {
    if (r.endBalance > max) {
      max = r.endBalance;
    }
  }
  if (!(max > 0)) {
    max = 1;
  }
  const px = (month: number) => CHART.left + (month / span) * (CHART.w - CHART.left - CHART.right);
  const py = (value: number) =>
    CHART.h - CHART.bottom - (value / max) * (CHART.h - CHART.top - CHART.bottom);
  const pt = (month: number, value: number) => px(month).toFixed(1) + "," + py(value).toFixed(1);
  const bal: string[] = [pt(0, principal)];
  const dep: string[] = [pt(0, principal)];
  let cum = 0;
  for (const r of rows) {
    cum += r.months;
    bal.push(pt(cum, r.endBalance));
    dep.push(pt(cum, r.totalDeposits));
  }
  return { balance: bal.join(" "), deposits: dep.join(" "), max };
}

function r2(n: number) {
  return (Math.round(n * 100) / 100).toFixed(2);
}

function r2n(n: number) {
  return Math.round(n * 100) / 100;
}

export function buildCsv(rows: YearRow[]) {
  const lines: string[] = [
    "year,months,deposits,interest,end_balance,total_contributed,total_interest,real_balance",
  ];
  for (const r of rows) {
    lines.push(
      [
        r.label,
        String(r.months),
        r2(r.deposits),
        r2(r.interest),
        r2(r.endBalance),
        r2(r.totalDeposits),
        r2(r.totalInterest),
        r2(r.realBalance),
      ].join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}

export function buildTsv(rows: YearRow[]) {
  const lines: string[] = [
    ["Year", "Months", "Deposits", "Interest", "End balance", "Total contributed", "Total interest", "Real balance"].join("\t"),
  ];
  for (const r of rows) {
    lines.push(
      [
        r.label,
        String(r.months),
        r2(r.deposits),
        r2(r.interest),
        r2(r.endBalance),
        r2(r.totalDeposits),
        r2(r.totalInterest),
        r2(r.realBalance),
      ].join("\t"),
    );
  }
  return lines.join("\n");
}

export function buildReportText(inp: SimInput, res: SimResult, fmt: (n: number) => string) {
  const per = inp.contributionStep === 12 ? "per year" : "per month";
  const when = inp.atStart ? "start of each period" : "end of each period";
  const lines: string[] = [
    "Compound interest report (ToolGlobe Pro)",
    "",
    "Starting amount: " + fmt(inp.principal),
    "Regular deposit: " + fmt(inp.contribution) + " " + per + " (" + when + ")",
    "Yearly deposit increase: " + String(inp.growthPercent) + "%",
    "Annual interest rate: " + String(inp.ratePercent) + "%",
    "Compounded: " + String(inp.compounding) + " times per year",
    "Time: " + formatDuration(inp.totalMonths),
    "Expected inflation: " + String(inp.inflationPercent) + "%",
    "",
    "Future value: " + fmt(res.finalBalance),
    "Total contributed: " + fmt(res.totalContributed),
    "Total interest earned: " + fmt(res.totalInterest),
    "Value in today's money: " + fmt(res.realValue),
    "Effective annual rate: " + res.effectiveRate.toFixed(3) + "%",
    "Doubling time: " + (res.doublingYears > 0 ? res.doublingYears.toFixed(1) + " years" : "not applicable"),
    "",
    "Estimate only. Not financial advice. Taxes and fees are not included.",
  ];
  return lines.join("\n");
}

export function buildJson(inp: SimInput, res: SimResult) {
  return JSON.stringify(
    {
      tool: "ToolGlobe Pro Compound Interest Calculator",
      generatedAt: new Date().toISOString(),
      inputs: {
        startingAmount: inp.principal,
        regularDeposit: inp.contribution,
        depositEveryMonths: inp.contributionStep,
        depositAtStartOfPeriod: inp.atStart,
        yearlyDepositIncreasePercent: inp.growthPercent,
        annualRatePercent: inp.ratePercent,
        compoundingPerYear: inp.compounding,
        totalMonths: inp.totalMonths,
        inflationPercent: inp.inflationPercent,
      },
      results: {
        futureValue: r2n(res.finalBalance),
        totalContributed: r2n(res.totalContributed),
        totalInterest: r2n(res.totalInterest),
        valueInTodaysMoney: r2n(res.realValue),
        effectiveAnnualRatePercent: Math.round(res.effectiveRate * 1000) / 1000,
        doublingYears: Math.round(res.doublingYears * 10) / 10,
      },
      years: res.rows.map((r) => ({
        year: r.label,
        months: r.months,
        deposits: r2n(r.deposits),
        interest: r2n(r.interest),
        endBalance: r2n(r.endBalance),
        totalContributed: r2n(r.totalDeposits),
        totalInterest: r2n(r.totalInterest),
        realBalance: r2n(r.realBalance),
      })),
    },
    null,
    2,
  );
}

export function toQuery(f: Fields, currency: string) {
  const p = new URLSearchParams();
  p.set("p", f.principal);
  p.set("c", f.contribution);
  p.set("r", f.rate);
  p.set("y", f.years);
  p.set("m", f.months);
  p.set("g", f.growth);
  p.set("i", f.inflation);
  p.set("n", String(f.compounding));
  p.set("s", String(f.step));
  p.set("a", f.atStart ? "1" : "0");
  p.set("cur", currency);
  return p.toString();
}

export function fromQuery(search: string) {
  const p = new URLSearchParams(search);
  const fields: Partial<Fields> = {};
  const readText = (key: string, set: (v: string) => void) => {
    const v = p.get(key);
    if (v !== null && v.length <= 20) {
      set(v);
    }
  };
  readText("p", (v) => {
    fields.principal = v;
  });
  readText("c", (v) => {
    fields.contribution = v;
  });
  readText("r", (v) => {
    fields.rate = v;
  });
  readText("y", (v) => {
    fields.years = v;
  });
  readText("m", (v) => {
    fields.months = v;
  });
  readText("g", (v) => {
    fields.growth = v;
  });
  readText("i", (v) => {
    fields.inflation = v;
  });
  const nRaw = Number(p.get("n") ?? "");
  if (COMPOUNDING.some((c) => c.id === nRaw)) {
    fields.compounding = nRaw;
  }
  const sRaw = Number(p.get("s") ?? "");
  if ([1, 12].includes(sRaw)) {
    fields.step = sRaw;
  }
  const a = p.get("a");
  if (a === "1") {
    fields.atStart = true;
  }
  if (a === "0") {
    fields.atStart = false;
  }
  const cur = p.get("cur") ?? "";
  const curOk = CURRENCIES.some((c) => c.code === cur);
  return {
    fields,
    currency: curOk ? cur : "",
    found: Object.keys(fields).length > 0,
  };
}
