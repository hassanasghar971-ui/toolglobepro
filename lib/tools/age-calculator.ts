export const ageCalculatorTool = {
  slug: "age-calculator",
  name: "Age & Date Difference Calculator",
  h1: "Age Calculator and Date Difference Calculator (Free)",
  tagline: "Find your exact age or the time between two dates, in years, months, days and more.",
  metaTitle: "Age Calculator & Date Difference Calculator - Exact Years, Months, Days",
  metaDescription:
    "Calculate your exact age or the number of days between two dates. See years, months, weeks, weekdays, next birthday and more. Free, private and instant.",
  category: "time-date-tools",
  icon: "clock",
  keywords: [
    "age calculator",
    "calculate age from date of birth",
    "date difference calculator",
    "days between two dates",
    "how many days until my birthday",
    "how old am i",
    "weeks between dates",
    "weekdays between two dates",
    "exact age in years months days",
  ],
  intro:
    "How old are you exactly, in years, months and days? How many days are there between two dates? This calculator answers both questions in one place. Enter a date of birth to see your exact age, your total days lived, the weekday you were born on and the countdown to your next birthday. Or switch to date difference mode to measure the gap between any two dates, including the number of weekdays. It all runs in your browser, so the dates you enter are never sent anywhere.",
  howTo: [
    "Choose Age calculator or Date difference at the top.",
    "For age, pick your date of birth. The second date is set to today, and you can change it to see your age on any other day.",
    "For a date difference, pick a start date and an end date. If the start is later, the tool swaps them for you.",
    "Read the headline result in years, months and days, then check the totals for weeks, days, hours and minutes.",
    "Press Copy result to paste a one line summary into a message or document.",
  ],
  sections: [
    {
      heading: "How the age is worked out",
      paragraphs: [
        "The tool first counts whole years and months from the start date, then counts the days that are left over. For example, from 15 January 2000 to 27 November 2026 that is 26 years, 10 months and 12 days. Counting whole months first keeps the result stable and avoids odd results around months of different lengths.",
        "A birthday on 29 February is a special case. In years that are not leap years this tool counts the birthday on 28 February. Some countries and legal systems use 1 March instead, so if the exact date matters for a legal purpose, check the rule that applies to you.",
      ],
    },
    {
      heading: "Days, weeks, weekdays and totals",
      paragraphs: [
        "Besides the years, months and days breakdown, the tool shows the total number of days between the dates, the same period as weeks plus leftover days, and the total in months, hours and minutes. Hours and minutes are simply whole calendar days multiplied by 24 and 1,440, so they do not depend on daylight saving changes or on the time of day you were born.",
        "In date difference mode you also get the number of weekdays, meaning Monday to Friday. This is handy for estimating working days between two dates. It does not know about public holidays, which differ by country and year, so subtract those yourself if you need an exact figure. You can also choose to count the end date as well, which adds one day to the totals, a common need for booking periods and contracts.",
      ],
    },
    {
      heading: "Everyday uses",
      paragraphs: [
        "People use a date calculator for birthdays and anniversaries, for working out how long ago something happened, for counting down to an exam or an event, for notice periods and project deadlines, and for checking an age against a minimum age requirement. The next birthday panel tells you the date and how many days are left, and what age you will be turning.",
        "Because you can pick any second date, you can also answer questions such as how old someone will be on a future date, or how old a person was when an event took place.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "Everything is calculated on your own device. The dates you type are not uploaded, saved or shared, and nothing is stored in your browser either. Closing the tab clears it all.",
      ],
    },
  ],
  faqs: [
    {
      q: "How is my exact age calculated?",
      a: "The tool counts complete years and months since your birth date, then the remaining days. The result is the same breakdown you would get by counting on a calendar.",
    },
    {
      q: "What happens if I was born on 29 February?",
      a: "In years without a 29 February the birthday is counted on 28 February. Some legal systems use 1 March, so check the local rule if it matters officially.",
    },
    {
      q: "Does it include the end date in the count?",
      a: "Not by default. In date difference mode, tick the option to count the end date as well, which adds one day to the totals.",
    },
    {
      q: "Does the weekday count skip public holidays?",
      a: "No. It counts Monday to Friday only. Holidays vary by country and year, so subtract them yourself if you need working days.",
    },
    {
      q: "Can I find my age on a past or future date?",
      a: "Yes. Change the second date in the age calculator to any date after your birth date and the result updates straight away.",
    },
    {
      q: "Are my dates stored or uploaded?",
      a: "No. The calculation runs in your browser and nothing is sent to a server or saved.",
    },
  ],
  features: [
    "Exact age in years, months and days",
    "Age on any past or future date",
    "Next birthday date, countdown and age you will turn",
    "Weekday of birth",
    "Date difference with weeks, weekdays, hours and minutes",
    "Optional end date counting",
    "Automatic swap if the dates are in the wrong order",
    "100% private, no upload",
  ],
  schemaType: "WebApplication",
  related: ["timestamp-converter", "emi-calculator", "pomodoro-timer"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default ageCalculatorTool;
