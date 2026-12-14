export const TAB_TEXT: { [key: string]: string } = {
  explain: "Explain",
  builder: "Builder",
};

export const PRESET_TEXT: { [key: string]: string } = {
  everyMinute: "Every minute",
  every5: "Every 5 minutes",
  every15: "Every 15 minutes",
  hourly: "Every hour",
  daily: "Daily at midnight",
  daily9: "Daily at 9:00",
  weekdays9: "Weekdays at 9:00",
  weekly: "Sundays at midnight",
  monthly: "1st of the month",
  yearly: "Every 1 January",
  every6h: "Every 6 hours",
  twice: "Twice a day",
};

export const KIND_TEXT: { [key: string]: string } = {
  minutes: "Every few minutes",
  hours: "Every few hours",
  daily: "Every day",
  weekly: "Certain weekdays",
  monthly: "Once a month",
  yearly: "Once a year",
};

export const ZONE_TEXT: { [key: string]: string } = {
  local: "My device time",
  utc: "UTC",
};

export const FIELD_LABELS = ["Minute", "Hour", "Day of month", "Month", "Day of week"];

export const FIELD_RANGE = [
  "0 to 59",
  "0 to 23",
  "1 to 31",
  "1 to 12 or JAN to DEC",
  "0 to 6 or SUN to SAT, and 7 also means Sunday",
];

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const SYNTAX_ROWS: { symbol: string; meaning: string }[] = [
  { symbol: "*", meaning: "Any value. A star in the hour field means every hour." },
  { symbol: "1,15", meaning: "A list. Day of month 1,15 means the 1st and the 15th." },
  { symbol: "1-5", meaning: "A range. Day of week 1-5 means Monday to Friday." },
  { symbol: "*/15", meaning: "A step. Minute */15 means 0, 15, 30 and 45." },
  { symbol: "10-40/10", meaning: "A step inside a range: 10, 20, 30 and 40." },
  { symbol: "JAN, MON", meaning: "Month names JAN to DEC and day names SUN to SAT work too." },
  { symbol: "0 or 7", meaning: "Both mean Sunday in the day of week field." },
  { symbol: "@daily", meaning: "Shortcuts: @hourly, @daily, @weekly, @monthly and @yearly." },
];

export const WORDS = {
  everyMinute: "Every minute",
  everyNMinutes: (n: number) => "Every " + String(n) + " minutes",
  everyNHours: (n: number, minute: number) => "Every " + String(n) + " hours, at minute " + String(minute),
  atTimes: (list: string) => "At " + list,
  atMinutesEveryHour: (list: string, count: number) =>
    (count === 1 ? "At minute " : "At minutes ") + list + " past every hour",
  betweenHours: (from: string, to: string) => "between " + from + " and " + to,
  inHours: (list: string) => "during hours " + list,
  atMinutesPastHours: (minutes: string, minuteCount: number, hours: string, hourCount: number) =>
    (minuteCount === 1 ? "At minute " : "At minutes ") + minutes + " past " + (hourCount === 1 ? "hour " : "hours ") + hours,
  numberRange: (from: number, to: number) => String(from) + " through " + String(to),
  onDays: (list: string, count: number) => (count === 1 ? "on day " : "on days ") + list + " of the month",
  everyNthDay: (n: number) => "every " + String(n) + " days of the month, starting on day 1",
  inMonths: (list: string) => "in " + list,
  onWeekdays: (list: string) => "on " + list,
  weekdayRange: (from: string, to: string) => "on " + from + " through " + to,
  domOrDow: (dayOfMonth: string, dayOfWeek: string) => dayOfMonth + ", or " + dayOfWeek,
  join: (parts: string[]) => parts.join(", "),
  list: (items: string[]) => {
    if (items.length < 2) {
      return items.join("");
    }
    return items.slice(0, items.length - 1).join(", ") + " and " + (items[items.length - 1] ?? "");
  },
  dayNames: DAY_NAMES,
  monthNames: MONTH_NAMES,
};

export const CRON_TEXT = {
  intro:
    "Type a cron expression to see it in plain English and its next run times. Or open the Builder tab and make one from a few choices. Nothing leaves your browser.",
  expressionTitle: "Cron expression",
  expressionLabel: "Five fields: minute, hour, day of month, month, day of week",
  expressionPlaceholder: "Example: 30 9 * * 1-5",
  presetsLabel: "Quick examples",
  meaningTitle: "In plain English",
  macroNote: (macro: string, expanded: string) => macro + " is a shortcut for " + expanded,
  fieldsTitle: "Field by field",
  valuesAll: (min: number, max: number) => "every value (" + String(min) + " to " + String(max) + ")",
  moreValues: (n: number) => " and " + String(n) + " more",
  runsTitle: "Next run times",
  zoneLabel: "Time zone",
  countLabel: "How many runs",
  countChip: (id: string) => id + " runs",
  startLabel: "Start from (optional)",
  startHint: "Leave empty to count from now. The time is read in the time zone chosen above.",
  useNow: "Use now",
  refresh: "Refresh",
  startBad: "That start time is not a real date, so the list counts from now instead.",
  zoneNote: (utc: boolean, name: string) =>
    utc
      ? "Times are shown in UTC."
      : name === ""
        ? "Times are shown in your device time zone."
        : "Times are shown in your device time zone (" + name + ").",
  cappedNote: (found: number) =>
    found === 0
      ? "No run found in the next 3,000 days (about 8 years). This schedule may never match a real date."
      : "Only " + String(found) + (found === 1 ? " run" : " runs") + " found in the next 3,000 days (about 8 years).",
  inTime: (minutes: number) => {
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    const mins = minutes % 60;
    const parts: string[] = [];
    if (days > 0) {
      parts.push(String(days) + " d");
    }
    if (hours > 0) {
      parts.push(String(hours) + " h");
    }
    if (mins > 0 || parts.length === 0) {
      parts.push(String(mins) + " min");
    }
    return "in " + parts.join(" ");
  },
  snippetsTitle: "Ready-to-paste snippets",
  commandLabel: "Command to run (used in the crontab line and the Kubernetes job)",
  snippetCrontab: "crontab line",
  snippetGithub: "GitHub Actions schedule",
  snippetKube: "Kubernetes CronJob",
  githubNote: "GitHub Actions reads cron times in UTC and can start a job a few minutes late.",
  crontabNote: "In a crontab file, write a percent sign in the command as backslash percent.",
  copySnippet: "Copy",
  syntaxTitle: "Cron syntax cheat sheet",
  builderTitle: "Build a schedule",
  kindLabel: "How often should it run?",
  everyMinutesLabel: "Every how many minutes (1 to 59)",
  everyHoursLabel: "Every how many hours (1 to 23)",
  minuteLabel: "At minute (0 to 59)",
  hourLabel: "At hour (0 to 23, 24-hour clock)",
  weekdaysLabel: "On these days",
  domLabel: "Day of the month (1 to 31)",
  monthLabel: "Month",
  resultTitle: "Your cron expression",
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Reads standard 5-field cron: minute, hour, day of month, month, day of week. Seconds, a year field, and the symbols ?, L, W and # (Quartz and Spring style) are not supported.",
    "Next run times use your device clock and time zone, or UTC. Daylight saving gaps are skipped, and the search looks about 8 years ahead.",
    "Schedulers differ in small ways. This tool follows classic Vixie cron rules, including the either-or rule for day of month and day of week.",
    "It explains and builds schedules only. It does not run, save or send anything, and it cannot check that your command works.",
    "GitHub Actions reads cron times in UTC and may start a job a few minutes late. Kubernetes CronJobs use the controller time zone unless you set one.",
    "In a crontab file, a percent sign in the command must be written as backslash percent.",
    "Your last expression, options and command are saved in this browser only. Pasted text is never uploaded.",
  ],
  copyExpression: "Copy expression",
  copyMeaning: "Copy meaning",
  download: "Download .txt",
  share: "Share",
  paste: "Paste",
  clear: "Clear",
  example: "Load example",
  explainThis: "Explain this",
  reset: "Reset all",
  resetSure: "Tap again to reset",
  resetAsk: "Tap Reset all again within 5 seconds to clear everything.",
  resetDone: "Everything is back to the defaults.",
  exampleLoaded: "Example loaded.",
  movedToExplain: "Moved to the Explain tab.",
  labelExpression: "Expression",
  labelMeaning: "Meaning",
  labelSnippet: "Snippet",
  copied: (what: string) => what + " copied.",
  copyFailed: "Copy was blocked. Select the text and copy it by hand.",
  pasted: "Pasted.",
  pasteEmpty: "The clipboard is empty.",
  pasteFailed: "Paste was blocked. Long-press the box and choose Paste.",
  downloaded: "Saved cron-schedule.txt.",
  shareTitle: "Cron schedule",
  summaryExpression: "Cron expression",
  summaryMeaning: "Meaning",
  summaryZone: "Time zone",
  summaryRuns: "Next runs",
  headlineOk: (notes: number) => "Valid expression, notes: " + String(notes),
  headlineBad: "Not valid yet. Read the message above.",
  headlineBuilder: (expr: string) => "Your expression: " + expr,
  errorText: (code: string, index: number, detail: string) => {
    const field = FIELD_LABELS[index] ?? "";
    const range = FIELD_RANGE[index] ?? "";
    if (code === "empty") {
      return "Type or paste a cron expression above, or tap one of the examples.";
    }
    if (code === "tooLong") {
      return "That is too long for a cron expression.";
    }
    if (code === "reboot") {
      return "@reboot runs when the machine starts, so it has no schedule to explain.";
    }
    if (code === "badMacro") {
      return "\"" + detail + "\" is not a known shortcut. Use @hourly, @daily, @weekly, @monthly or @yearly.";
    }
    if (code === "fieldCount") {
      return "A standard cron expression has 5 fields, but this one has " + detail + ".";
    }
    if (code === "extraFields") {
      return "This has " + detail + " fields. Seconds and year fields belong to Quartz or Spring style cron, which this tool does not read. Use the 5-field format.";
    }
    if (code === "quartz") {
      return "The " + field + " field uses \"" + detail + "\", which is Quartz-only syntax (?, L, W, #). Use a plain 5-field cron expression.";
    }
    if (code === "outOfRange") {
      return "In the " + field + " field, \"" + detail + "\" is outside the allowed range (" + range + ").";
    }
    if (code === "badRange") {
      return "In the " + field + " field, the range \"" + detail + "\" runs backwards. Write the lower number first.";
    }
    if (code === "badStep") {
      return "In the " + field + " field, the step in \"" + detail + "\" must be a whole number of 1 or more, and not larger than the field.";
    }
    return "The " + field + " field has \"" + detail + "\", which is not a number or a name this tool can read.";
  },
  warningText: (code: string, detail: string) => {
    if (code === "orRule") {
      return "Both day of month and day of week are set. Standard cron runs on days that match either one, not only days that match both.";
    }
    if (code === "frequent") {
      return "This runs every minute. Many hosts limit that, and GitHub Actions does not run schedules more often than every 5 minutes.";
    }
    if (code === "unevenMinutes") {
      return "A step of " + detail + " does not divide 60 evenly. The count restarts every hour, so the gap before the next hour will be shorter.";
    }
    if (code === "unevenHours") {
      return "A step of " + detail + " does not divide 24 evenly. The count restarts every day, so the last gap of the day will be shorter.";
    }
    return "";
  },
};
