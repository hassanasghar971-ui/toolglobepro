function num(n: number): string {
  return n.toLocaleString("en-US");
}

function unit(n: number, one: string, many: string): string {
  return `${num(n)} ${n === 1 ? one : many}`;
}

export const DATE_TEXT = {
  num,
  days: (n: number) => unit(n, "day", "days"),
  workingDays: (n: number) => unit(n, "working day", "working days"),
  longDate: (weekday: string, day: number, month: string, year: number) =>
    `${weekday}, ${day} ${month} ${year}`,
  weekdayNames: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  monthNames: [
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
  ],
  tabsLabel: "Choose a calculation",
  tabs: [
    { id: "between", label: "Days between" },
    { id: "add", label: "Add or subtract" },
    { id: "working", label: "Working days" },
    { id: "info", label: "Date info" },
    { id: "countdown", label: "Countdown" },
  ],
  startDate: "Start date",
  endDate: "End date",
  fromDate: "Starting date",
  today: "Today",
  swap: "Swap dates",
  example: "Load example",
  includeEnd: "Count the end day too",
  betweenNote:
    "Working days on this tab use the weekend and holidays you set on the Working days tab.",
  needStart: "Pick a start date to see the result.",
  needEnd: "Pick an end date to see the result.",
  needDate: "Pick a date to see the result.",
  badAmount: "Use whole numbers only, up to 1,000,000.",
  outOfRange: "That result falls outside the years 1 to 9999.",
  loading: "Loading the clock...",
  badTime: "That time is not valid. Use hours and minutes.",
  needTarget: "Pick a date for the countdown.",
  rowFrom: "From",
  rowTo: "To",
  rowWeeksDays: "Weeks and days",
  weeksAndDays: (w: number, d: number) => `${unit(w, "week", "weeks")}, ${unit(d, "day", "days")}`,
  rowYmd: "Years, months and days",
  ymdText: (y: number, m: number, d: number) =>
    `${unit(y, "year", "years")}, ${unit(m, "month", "months")}, ${unit(d, "day", "days")}`,
  rowHours: "Hours",
  rowMinutes: "Minutes",
  rowSeconds: "Seconds",
  rowWorking: "Working days",
  rowOff: "Weekend and holiday days",
  reversedNote: "The end date is before the start date, so the days were counted backwards.",
  includeNoteOn: "The first and the last day are both counted.",
  includeNoteOff: "The end day is not counted.",
  add: "Add",
  subtract: "Subtract",
  fieldYears: "Years",
  fieldMonths: "Months",
  fieldWeeks: "Weeks",
  fieldDays: "Days",
  addPresets: [
    { label: "1 week", years: 0, months: 0, weeks: 1, days: 0 },
    { label: "30 days", years: 0, months: 0, weeks: 0, days: 30 },
    { label: "90 days", years: 0, months: 0, weeks: 0, days: 90 },
    { label: "6 months", years: 0, months: 6, weeks: 0, days: 0 },
    { label: "1 year", years: 1, months: 0, weeks: 0, days: 0 },
  ],
  rowStart: "Starting date",
  rowShift: "Difference",
  shiftText: (n: number) => {
    if (n === 0) return "Same day";
    const sign = n > 0 ? "+" : "-";
    return `${sign}${unit(Math.abs(n), "day", "days")}`;
  },
  rowDayOfYear: "Day of the year",
  dayOfYearText: (a: number, b: number) => `Day ${num(a)} of ${num(b)}`,
  rowWeek: "ISO week",
  weekText: (w: number, y: number) => `Week ${w} of ${y}`,
  modeCount: "Count working days",
  modeAdd: "Add working days",
  weekendTitle: "Your weekend",
  weekendOptions: [
    { id: "satsun", label: "Sat and Sun" },
    { id: "frisat", label: "Fri and Sat" },
    { id: "sun", label: "Sunday only" },
    { id: "none", label: "No weekend" },
  ],
  workAmount: "Working days to move",
  moveForward: "Forward",
  moveBack: "Backward",
  holidaysTitle: "Holidays to skip (optional)",
  holidaysPlaceholder: "2026-12-25\n2027-01-01",
  holidaysCount: (n: number) =>
    n === 0 ? "No holidays added yet." : `${unit(n, "holiday", "holidays")} counted.`,
  badHolidays: (count: number, list: string) =>
    `${unit(count, "entry was", "entries were")} not understood: ${list}. Use YYYY-MM-DD, for example 2026-12-25.`,
  tooManyHolidays: "Only the first 1,000 holidays are used.",
  paste: "Paste holidays",
  clear: "Clear holidays",
  pasted: "Holidays pasted.",
  pasteEmpty: "The clipboard is empty.",
  pasteFailed: "Could not read the clipboard. Paste into the box by hand instead.",
  cleared: "Holidays cleared.",
  rowTotalDays: "Calendar days",
  rowWeekendDays: "Weekend days skipped",
  rowHolidayDays: "Holidays skipped",
  rowRule: "Weekend rule",
  workCountNote: "Both the first and the last day are included when they are working days.",
  addWorkSub: (count: number, back: boolean) =>
    `${back ? "Counting back" : "Counting forward"} ${unit(count, "working day", "working days")}, skipping weekends and your holidays.`,
  rowMoved: "Working days moved",
  rowCalendar: "Calendar days passed",
  prevDay: "Previous day",
  nextDay: "Next day",
  rowQuarter: "Quarter",
  quarterText: (q: number) => `Quarter ${q}`,
  rowMonthLength: "Days in this month",
  rowLeap: "Leap year",
  yes: "Yes",
  no: "No",
  rowDaysLeft: "Days left in the year",
  rowToday: "Compared with today",
  relative: (diff: number) => {
    if (diff === 0) return "Today";
    if (diff === 1) return "Tomorrow";
    if (diff === -1) return "Yesterday";
    return diff > 0 ? `In ${num(diff)} days` : `${num(Math.abs(diff))} days ago`;
  },
  targetDate: "Target date",
  targetTime: "Target time",
  targetName: "Name (optional)",
  namePlaceholder: "Birthday, trip, exam...",
  presets: [
    { label: "New Year", month: 1, day: 1 },
    { label: "Valentine's Day", month: 2, day: 14 },
    { label: "US Independence Day", month: 7, day: 4 },
    { label: "Pakistan Independence Day", month: 8, day: 14 },
    { label: "Halloween", month: 10, day: 31 },
    { label: "Christmas", month: 12, day: 25 },
  ],
  rowDays: "Days",
  rowTotalHours: "Total hours",
  rowTarget: "Target",
  countHeadline: (days: number, past: boolean) => {
    if (days < 1) return past ? "Less than a day ago" : "Less than a day left";
    const text = unit(days, "day", "days");
    return past ? `${text} ago` : `${text} left`;
  },
  countSub: (name: string, past: boolean) => {
    if (name === "") return past ? "Since your date and time" : "Until your date and time";
    return past ? `Since ${name}` : `Until ${name}`;
  },
  copy: "Copy result",
  download: "Download .txt",
  share: "Share",
  reset: "Reset all",
  resetSure: "Tap again to reset",
  resetAsk: "Tap Reset all again within 5 seconds to confirm.",
  resetDone: "Everything is back to the defaults.",
  copied: "Result copied.",
  copyFailed: "Could not copy. Select the text by hand instead.",
  nothingToCopy: "There is no result to use yet. Fill in the dates first.",
  downloaded: "File saved.",
  reportTitle: "Date calculator result",
  shareTitle: "Date calculator result",
  fileName: (tab: string) => `date-calculator-${tab}.txt`,
  limitsTitle: "What this calculator can do, and its limits",
  limits: [
    "It works with calendar dates from year 1 to year 9999, using the usual leap-year rules for every year.",
    "Dates are plain calendar days, so time zones and daylight saving never shift a result.",
    "Days between does not count the end day unless you switch on Count the end day too.",
    "Adding months to a date near the end of a month lands on the last day of the shorter month, so 31 January plus one month is 28 or 29 February.",
    "Working days only know the weekend you pick and the holidays you type. Public holidays are not built in, because they differ by country and year.",
    "Holidays must be typed as YYYY-MM-DD, and up to 1,000 of them are used.",
    "Week numbers follow ISO 8601 (weeks start on Monday and week 1 holds the first Thursday). Some countries number weeks differently.",
    "The countdown uses your device clock and time zone and is not synced to a time server. If the phone sleeps, it catches up when you return.",
    "Your weekend, holidays and countdown are saved in this browser only. Nothing is uploaded, and the dates you pick are not stored. Labels are in English for now.",
  ],
};
