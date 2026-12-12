export const dateCalculatorTool = {
  slug: "date-calculator",
  name: "Date Calculator",
  h1: "Date Calculator: Days Between Dates, Add Days and Working Days",
  tagline:
    "Count the days between two dates, add or subtract time, skip weekends and holidays, or count down to an event.",
  metaTitle: "Free Date Calculator Online, No Sign-Up",
  metaDescription:
    "Free online date calculator: days between dates, add or subtract time, count working days with holidays, plus a live countdown. No sign-up, nothing uploaded.",
  category: "time-date-tools",
  icon: "clock",
  keywords: [
    "date calculator",
    "days between two dates",
    "add days to a date",
    "subtract days from a date",
    "working days calculator",
    "business days between dates",
    "week number calculator",
    "countdown to a date",
    "date difference calculator",
  ],
  intro:
    "Free Forever, and nothing to install. This date calculator answers the questions people really type into search: how many days are there between two dates, what date is 90 days from today, how many working days until a deadline, which week of the year is it, and how long until the big day. It all runs in your browser, so nothing is uploaded and you never need an account.",
  howTo: [
    "Choose a tab: Days between, Add or subtract, Working days, Date info or Countdown.",
    "Pick your dates with the date field, or tap Today. The tool opens with an example already filled in so you can see a result at once.",
    "To add or subtract, type years, months, weeks and days and choose Add or Subtract. For working days, pick your weekend and paste any holidays as YYYY-MM-DD.",
    "Read the answer under the inputs. It updates every time you change something.",
    "Tap Copy result, Download .txt or Share to keep the answer.",
  ],
  sections: [
    {
      heading: "Counting days the way you actually need them",
      paragraphs: [
        "Pick a start and an end date and you get the gap in days, in weeks and days, in years, months and days, and in hours, minutes and seconds. By default the end day is not counted, which is how most people measure a gap: 1 June to 2 June is one day.",
        "If you are counting a hotel stay, a leave request or a course where both the first and the last day count, switch on Count the end day too. If you type the dates the wrong way round, the tool simply counts backwards and tells you so.",
      ],
    },
    {
      heading: "Working days, weekends and holidays",
      paragraphs: [
        "Choose your weekend (Saturday and Sunday, Friday and Saturday, Sunday only, or none), paste your holidays as YYYY-MM-DD, and the tool counts the working days between two dates. It can also move forward or backward by a number of working days, which is handy for delivery dates, notice periods and payment terms.",
        "Public holidays are not built in, because they differ by country, region and year. You add the ones that matter to you, and the result shows how many weekend and holiday days were skipped.",
      ],
    },
    {
      heading: "Adding, subtracting, week numbers and countdowns",
      paragraphs: [
        "Add or subtract years, months, weeks and days in one go. Months behave the way a calendar does: 31 January plus one month lands on the last day of February, not in March. The result shows its weekday, day of the year and week number so you can check it quickly.",
        "The Date info tab shows the weekday, day of the year, ISO week number, quarter and whether the year is a leap year. The Countdown tab ticks live down to a date and time you choose, with quick picks such as New Year, Christmas and Pakistan Independence Day.",
      ],
    },
    {
      heading: "What it does not do",
      paragraphs: [
        "It does not know public holidays, it does not work out ages (the Age Calculator is better for birthdays), and it uses today's calendar rules even for very old dates. The countdown relies on your device clock rather than a time server.",
      ],
    },
  ],
  faqs: [
    {
      q: "How many days are there between two dates?",
      a: "Pick a start and an end date on the Days between tab and the answer appears straight away, along with the same gap in weeks, in years, months and days, and in hours, minutes and seconds. Dates are treated as plain calendar days, so time zones and daylight saving never change the count.",
    },
    {
      q: "Does it count the first and last day?",
      a: "By default the end day is not counted, so 1 June to 2 June is one day. That matches how most people measure a gap. For a hotel stay, a leave request or a course where both the first and the last day count, switch on Count the end day too and the total goes up by one.",
    },
    {
      q: "How do I count working days between two dates?",
      a: "Open the Working days tab, pick your weekend, add any holidays as YYYY-MM-DD and choose the two dates. Both the first and the last day are included when they are working days, and the tool shows how many weekend and holiday days it skipped.",
    },
    {
      q: "Can I use a Friday and Saturday weekend?",
      a: "Yes. Choose Fri and Sat, Sat and Sun, Sunday only, or no weekend at all. Your choice is remembered in this browser and is also used for the working-day line on the Days between tab.",
    },
    {
      q: "What is 31 January plus one month?",
      a: "A calendar has no 31 February, so the tool lands on the last day of the shorter month: 28 February in most years and 29 February in a leap year. The same rule applies to any month-end date, and it is how most spreadsheets and programming languages behave.",
    },
    {
      q: "How is the week number worked out?",
      a: "The tool uses the ISO 8601 rule: weeks start on Monday and week 1 is the week that contains the first Thursday of the year. Some countries and calendars number weeks differently, so check which rule your employer or school uses.",
    },
    {
      q: "How accurate is the countdown?",
      a: "It uses the clock and time zone of your device, so it is only as accurate as that clock. It is not synced to a time server. If your phone sleeps or you switch apps, the numbers jump to the correct value when you come back.",
    },
    {
      q: "Does it handle leap years and very old dates?",
      a: "Yes. Leap years follow the usual rule (every fourth year, except century years not divisible by 400) and dates from year 1 to year 9999 are accepted. Very old dates use today's calendar rules rather than historical ones, which is fine for most questions but not for historical research.",
    },
  ],
  features: [
    "Days between two dates, with an option to count the end day too",
    "The same gap in weeks, years, months, hours, minutes and seconds",
    "Add or subtract years, months, weeks and days in one step",
    "Month-end dates handled the way a calendar does",
    "Working days with Sat and Sun, Fri and Sat, Sunday-only or no weekend",
    "Your own holiday list, pasted as YYYY-MM-DD",
    "Weekday, day of the year, ISO week number, quarter and leap-year check",
    "Live countdown with quick picks for fixed-date days",
    "Copy, download or share the result, free with no sign-up",
  ],
  schemaType: "WebApplication",
  related: [
    "age-calculator",
    "time-zone-converter",
    "timestamp-converter",
    "percentage-calculator",
    "pomodoro-timer",
    "unit-converter",
  ],
  datePublished: "2026-12-16",
  dateModified: "2026-12-16",
};

export default dateCalculatorTool;
