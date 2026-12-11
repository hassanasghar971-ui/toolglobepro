export const workHoursCalculatorTool = {
  slug: "work-hours-calculator",
  name: "Work Hours Calculator",
  h1: "Work Hours Calculator: Timesheet, Overtime and Pay",
  tagline: "Add up your shifts, take off breaks, and see total hours, overtime and pay in seconds.",
  metaTitle: "Free Work Hours Calculator, No Sign-Up",
  metaDescription:
    "Free online work hours calculator. Add shifts and breaks, handle overnight work, then see total hours, overtime and pay. No sign-up, nothing uploaded.",
  category: "productivity-tools",
  icon: "clock",
  keywords: [
    "work hours calculator",
    "timesheet calculator",
    "hours worked calculator",
    "time card calculator",
    "add hours and minutes",
    "overtime calculator",
    "convert minutes to decimal hours",
    "hours between two times",
    "overnight shift calculator",
  ],
  intro:
    "Work Hours Calculator is free forever. Type the start time, end time and break for each day, and it works out your total time in hours and minutes and in decimal hours, plus overtime and pay if you add a rate. Overnight shifts work too. Everything is calculated in your browser, so nothing is uploaded and you do not need an account.",
  howTo: [
    "Open the Timesheet tab and enter a start time, an end time and the break in minutes for each day you worked.",
    "Tap Copy row 1 to all if your shifts are the same, or Add day for extra rows.",
    "Optional: pick a rounding step, then type your hourly rate, an overtime limit and a multiplier.",
    "Read the total in hours and minutes and in decimal hours. It stays visible in the bar at the bottom of the screen.",
    "Copy the result, download a CSV for your records, or switch to Add times or Convert for quick sums and conversions.",
  ],
  sections: [
    {
      heading: "Hours and minutes versus decimal hours",
      paragraphs: [
        "Hours and minutes are not the same as decimal hours. 7:30 means seven hours and thirty minutes, but in decimal hours it is 7.5, because thirty minutes is half of sixty. Most payroll systems and spreadsheets want the decimal figure, so multiplying 7:30 by an hourly rate directly gives the wrong answer. This page shows both numbers side by side so you can use whichever your employer or invoice asks for.",
        "A quick way to remember it: 6 minutes is 0.1 of an hour, 15 minutes is 0.25, 30 minutes is 0.5 and 45 minutes is 0.75. The Convert tab includes a small chart of common minutes, and you can type your own value as 7:45, 7.75 or 7h 45m.",
      ],
    },
    {
      heading: "How overnight shifts, breaks and rounding are handled",
      paragraphs: [
        "If the end time is earlier than the start time, the calculator assumes the shift ran past midnight and adds 24 hours, so 22:00 to 06:00 counts as eight hours. Your break, in minutes, is taken off the same day.",
        "If you choose a rounding step, each day is rounded to the nearest 5, 6, 10, 15 or 30 minutes after the break is removed. That is a common way to match a timeclock policy, but employers differ, so check what yours actually uses.",
      ],
    },
    {
      heading: "What this page does not do",
      paragraphs: [
        "This is a calculator, not a time clock. It does not track you while you work, remember dates, or know about daylight saving changes, public holidays or local labour laws. Overtime uses one simple rule: hours above the limit you type are paid at the multiplier you choose. Daily overtime, double time on certain days and shift allowances are not included.",
        "Pay is a gross estimate before tax. Your days and settings are kept in this browser only, so clearing site data or closing a private window removes them.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I calculate hours worked between two times?",
      a: "Enter the start and end time on one row of the Timesheet and the total appears at once. Add your break in minutes and it is taken off. If the end is earlier than the start, the shift counts as overnight.",
    },
    {
      q: "How do I convert minutes to decimal hours?",
      a: "Divide the minutes by 60. For example, 45 minutes is 0.75 hours and 20 minutes is 0.33. Open the Convert tab, type something like 7:45 or 45 min, and you get the decimal figure and a chart of common values.",
    },
    {
      q: "How does it handle overnight shifts?",
      a: "When the end time is earlier than the start time, it adds 24 hours to the gap. A shift from 20:00 to 02:30 counts as 6 hours 30 minutes, and the row is marked overnight.",
    },
    {
      q: "Does it subtract lunch and other breaks?",
      a: "Yes. Type the unpaid break in minutes for each day, such as 30 or 45, and it is taken off that day before rounding. If a break is longer than the shift, the row is flagged and not counted.",
    },
    {
      q: "How is overtime calculated?",
      a: "You type an overtime limit in hours and a multiplier such as 1.5. Hours above the limit across the whole sheet are paid at your rate times the multiplier. Daily overtime and double-time rules are not included, so check your own contract.",
    },
    {
      q: "Can I add hours and minutes like 1h 30m plus 2:45?",
      a: "Yes. Open the Add times tab and put each time on its own line or separate them with commas or plus signs. It understands formats like 1:30, 2h 15m, 45 min and 1.5h, and a minus sign subtracts.",
    },
    {
      q: "Is my timesheet uploaded or stored on a server?",
      a: "No. All the maths happens in your browser and nothing is sent anywhere. Your days and settings are saved on your own device so they are there next time, and clearing site data removes them.",
    },
    {
      q: "Can I use it for payroll?",
      a: "Use it as a quick check or an estimate. Employers often have their own rounding, overtime and break rules, and pay shown here is before tax. Compare the result with your payslip or contract before relying on it.",
    },
  ],
  features: [
    "Overnight shifts counted correctly when the end time is earlier than the start",
    "Break minutes taken off each day",
    "Totals in hours and minutes and in decimal hours",
    "Optional rounding to 5, 6, 10, 15 or 30 minutes",
    "Overtime after a limit you choose, with your own multiplier",
    "Pay estimate from an hourly rate and a currency symbol",
    "Add times tab for sums like 1h 30m plus 45 min plus 1:15",
    "Convert tab with a minutes to decimal hours chart",
    "Copy, CSV download, Share, and your sheet saved in this browser",
  ],
  schemaType: "WebApplication",
  related: [
    "pomodoro-timer",
    "age-calculator",
    "time-zone-converter",
    "percentage-calculator",
    "timestamp-converter",
    "unit-converter",
  ],
  datePublished: "2026-12-16",
  dateModified: "2026-12-16",
};

export default workHoursCalculatorTool;
