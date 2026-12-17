/* All user-facing strings for the Hijri date converter. */

const GREG_MONTHS: string[] = [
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

const GREG_SHORT: string[] = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const HIJRI_MONTHS: string[] = [
  "Muharram",
  "Safar",
  "Rabi al-Awwal",
  "Rabi al-Thani",
  "Jumada al-Awwal",
  "Jumada al-Thani",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhul Qa'dah",
  "Dhul Hijjah",
];

const WEEKDAYS: string[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function daysText(n: number): string {
  return n + (n === 1 ? " day" : " days");
}

export const T = {
  privacyNote:
    "Nothing you type leaves this phone. There is no upload, no account and no server lookup.",

  tabNames: {
    g2h: "Gregorian to Hijri",
    h2g: "Hijri to Gregorian",
    keys: "Key dates in a year",
    hawl: "One Hijri year later",
  } as Record<string, string>,
  tabHelp: {
    g2h: "Pick a normal calendar date and see the Hijri date for it.",
    h2g: "Type a Hijri date and see the normal calendar date for it.",
    keys: "See the Ramadan, Eid and other Hijri dates that fall in one normal calendar year.",
    hawl: "Pick a start date and see the same Hijri date one Hijri year later, for example for a yearly reminder.",
  } as Record<string, string>,

  gregTitle: "Gregorian date",
  hijriTitle: "Hijri date",
  keysTitle: "Choose a year",
  hawlTitle: "Start date (Gregorian)",
  dayLabel: "Day",
  monthLabel: "Month",
  yearLabel: "Year",
  keysYearLabel: "Year (1900 to 2100)",
  monthPick: "Choose month",
  gregMonths: GREG_MONTHS,
  hijriMonths: HIJRI_MONTHS,
  weekdays: WEEKDAYS,
  todayBtn: "Today",
  prevDay: "Day before",
  nextDay: "Day after",
  loadExample: "Load example",

  settingsTitle: "Calendar settings",
  methodLabel: "Which Hijri calendar?",
  methodNames: {
    umalqura: "Umm al-Qura (Saudi)",
    civil: "Tabular civil",
  } as Record<string, string>,
  methodHelp: {
    umalqura:
      "The official Saudi calendar, taken from your browser's own calendar data. Best match for most online Hijri dates.",
    civil:
      "A fixed arithmetic pattern with no moon data. It always works, but a day can differ from the Saudi calendar.",
  } as Record<string, string>,
  umMissing:
    "Your browser has no Umm al-Qura data, so this page is using the tabular civil calendar instead.",
  adjLabel: "Adjust the Hijri date by days",
  adjHint:
    "Local moon sighting can start a month a day earlier or later than the calendar. If your local announcement differs, move this by one day.",
  adjName: (k: string): string => (Number(k) > 0 ? "+" + k : k),

  resultTitle: "Result",
  rowHijri: (method: string): string => "Hijri date (" + method + ")",
  rowOther: (method: string): string => "With " + method,
  rowGreg: (method: string): string => "Gregorian date (" + method + ")",
  rowWeekday: "Day of the week",
  rowStartHijri: "Start date in Hijri",
  rowEndHijri: "Same date one Hijri year later",
  rowEndGreg: "Falls on (Gregorian)",
  rowDays: "Days from start to that date",
  rowLeft: "From today",
  same: "Same date",
  differs: "Differs by a day or two. See the limits below.",
  shortenedNote:
    "Day 30 does not exist in that month next year, so day 29 is used.",
  daysText: daysText,
  leftText: (n: number): string => {
    if (n === 0) return "Today";
    return n > 0 ? daysText(n) + " left" : daysText(0 - n) + " ago";
  },

  eventNames: {
    newyear: "Islamic New Year (1 Muharram)",
    ashura: "Ashura (10 Muharram)",
    mawlid: "12 Rabi al-Awwal (Mawlid)",
    shaban: "15 Sha'ban (Shab-e-Barat)",
    ramadan: "First day of Ramadan",
    eidfitr: "Eid ul-Fitr (1 Shawwal)",
    arafah: "Day of Arafah (9 Dhul Hijjah)",
    eidadha: "Eid ul-Adha (10 Dhul Hijjah)",
  } as Record<string, string>,
  keysNote:
    "These are calendar dates only. The real start of Ramadan and Eid depends on local moon sighting.",

  gregText: (w: number, d: number, m: number, y: number): string =>
    (WEEKDAYS[w] ?? "") + ", " + d + " " + (GREG_MONTHS[m - 1] ?? "") + " " + y,
  gregShort: (d: number, m: number, y: number): string =>
    d + " " + (GREG_SHORT[m - 1] ?? "") + " " + y,
  hijriText: (d: number, m: number, y: number): string =>
    d + " " + (HIJRI_MONTHS[m - 1] ?? "") + " " + y + " AH",

  headEmpty: "Type a date to convert it",
  headFix: "Check the date you typed",
  headFailed: "Could not convert: press Reset",
  headConv: (a: string, b: string): string => a + " = " + b,
  headKeys: (y: number): string => "Key Hijri dates in " + y,
  headHawl: (d: string): string => "One Hijri year later: " + d,

  statusEmpty: "Type a date, or tap Load example, to see the result.",
  statusOk:
    "These dates come from a calendar rule, not from moon sighting. Local dates can differ by a day.",
  statusFix: "I cannot convert that date yet. Fix the box below and the result will appear.",
  statusFailed:
    "Something went wrong while converting. Press Reset and try again, or reload the page.",

  issueText: (code: string, hijri: boolean, max: number): string => {
    if (code === "bad") return "Use digits only in the number boxes, for example 8 or 1448.";
    if (code === "partial") return "Fill in the day, the month and the year.";
    if (code === "year") {
      return hijri
        ? "The Hijri year must be between 1318 and 1520."
        : "The year must be between 1900 and 2100.";
    }
    if (code === "month") return "Choose a month from the list.";
    if (code === "day") {
      return hijri
        ? "The day must be from 1 to 30."
        : "That month has only " + max + " days in that year.";
    }
    if (code === "nodate") {
      return "That Hijri month has only 29 days in this calendar for that year, so day 30 does not exist. Try day 29, or change the calendar.";
    }
    if (code === "outRange") {
      return "That date falls outside the years 1900 to 2100 once your adjustment is applied.";
    }
    return "Check the date you typed.";
  },

  copy: "Copy",
  copyRow: (label: string): string => "Copy " + label,
  copyAll: "Copy result",
  download: "Download .txt",
  share: "Share",
  undo: "Undo",
  reset: "Reset",
  resetArmed: "Tap again to reset",
  resetHint: "Tap Reset again within 5 seconds to go back to today and the default settings.",
  exampleLoaded: "Example loaded. Undo brings back what you had.",
  undone: "Undone.",
  cleared: "Reset to today. Undo brings it back.",
  copiedAll: "Result copied.",
  copiedValue: "Copied.",
  copyFailed: "Could not copy. Select the text and copy it by hand.",
  savedAt: (t: string): string => "Settings saved in this browser at " + t,
  notSaved: "Settings not saved: this browser blocks storage.",
  downloaded: "File downloaded.",

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It converts dates between the Gregorian and Hijri calendars for the years 1900 to 2100, and lists key Hijri dates for a year.",
    "The dates come from a calendar rule. The real start of a Hijri month, especially Ramadan and Eid, depends on moon sighting and can differ by a day or two between countries.",
    "Umm al-Qura is the Saudi calendar and the tabular civil calendar is a fixed pattern. They can differ by a day. Use the adjust buttons to match your local announcement.",
    "Umm al-Qura needs calendar data in your browser. If it is missing, this page says so and uses the tabular calendar.",
    "A Hijri day starts at sunset. This page counts whole calendar days from midnight.",
    "The result is not a religious ruling. It does not say which days you should observe.",
    "Only your calendar choice is saved in this browser. The dates you type are not saved or uploaded.",
  ],

  summaryTitle: "Hijri date result",
  summaryNote: "Calendar dates only. Check local moon-sighting announcements.",
};
