// File path: lib/tools/due-date-calculator.ts (verify exact path in your repo)
import type { ToolDefinition } from "@/lib/types";
export const dueDateCalculatorTool: ToolDefinition = {
  slug: "due-date-calculator",
  name: "Pregnancy Due Date Calculator",
  h1: "Free Pregnancy Due Date Calculator: Find Your Due Date and Week",
  tagline: "Pick a date, see your due date and how many weeks pregnant you are.",
  metaTitle: "Free Due Date Calculator, No Sign-Up",
  metaDescription:
    "Find your estimated due date from your last period, conception date, IVF transfer or scan. See your week and key dates. Free, online, no sign-up.",
  category: "time-date-tools",
  icon: "clock",
  keywords: [
    "due date calculator",
    "pregnancy due date calculator",
    "how many weeks pregnant am I",
    "pregnancy week calculator",
    "conception date calculator",
    "IVF due date calculator",
    "due date from last period",
    "due date by scan",
    "pregnancy calendar",
    "trimester calculator",
  ],
  intro:
    "This free pregnancy due date calculator works out your estimated due date from the first day of your last period, a known conception date, an IVF embryo transfer or a dating scan. It also shows how many weeks pregnant you are today, which trimester you are in, how many days are left and the dates you reach key weeks. It is free, needs no sign-up, and works out the dates in your browser.",
  howTo: [
    "Choose how you want to count: last period, conception date, IVF transfer or scan.",
    "Pick or type the date in the date box. Tap Load example to see a finished result at once.",
    "For a last period, check the cycle length. For IVF, choose the age of the embryo. For a scan, type the weeks and days from the report.",
    "Read your estimated due date, today's week and the days left. Tap Copy next to any row, or Copy summary to keep them all.",
    "Download the calendar file to add the due date, and the key dates if you like, to your phone calendar.",
  ],
  sections: [
    {
      heading: "How the estimated due date is worked out",
      paragraphs: [
        "A pregnancy is counted as 40 weeks, which is 280 days. When you start from your last period, the calculator adds 280 days to its first day. This is close to the traditional rule of adding nine months and seven days, although the two can differ by a few days.",
        "If your cycle is longer or shorter than 28 days, the date moves by the difference. A 32-day cycle moves the date four days later. The method assumes ovulation about two weeks before the next period.",
        "From a conception date the count is 266 days. For IVF it is 266 days minus the age of the embryo on the day of transfer, so a 5-day embryo gives 261 days from transfer. For a scan, the calculator counts back from the weeks and days on the report.",
      ],
    },
    {
      heading: "Which start point should you use?",
      paragraphs: [
        "If your periods are regular and you remember the date, the last period is the usual choice. If you know the conception date, use that tab. IVF dates are often the most exact, because the transfer day is known.",
        "If your cycles are irregular or you are unsure of the date, the dating scan is usually the better start point. Your doctor or midwife makes the final decision, and their date is the one to follow.",
      ],
    },
    {
      heading: "Weeks, days and trimesters",
      paragraphs: [
        "Pregnancy is described in finished weeks and extra days. 12 weeks and 3 days means you are in your 13th week. The result shows both, so the number you see here matches what you hear at a clinic.",
        "The first trimester runs up to 13 weeks and 6 days, the second from 14 weeks to 27 weeks and 6 days, and the third from 28 weeks. Some sources use slightly different cut-offs.",
      ],
    },
    {
      heading: "Adding the dates to your calendar",
      paragraphs: [
        "The calendar button creates a small .ics file on your phone. Open it and your calendar app offers to add the due date as an all-day event. You can also add the key dates, such as the start of the second and third trimester.",
        "The file is made in your browser. Nothing is sent anywhere, and you can delete it after importing.",
      ],
    },
    {
      heading: "Worked examples",
      paragraphs: [
        "If the last period began on 1 January 2026 and the cycle is 28 days, the estimated due date is 8 October 2026. With a 32-day cycle it moves to 12 October 2026.",
        "For a 5-day embryo transferred on 1 March 2026, adding 261 days gives an estimated due date of 17 November 2026.",
      ],
    },
    {
      heading: "Where the method comes from",
      paragraphs: [
        "The 280-day count and the IVF calculation follow standard obstetric dating, as described in the American College of Obstetricians and Gynecologists (ACOG) Committee Opinion 700, Methods for Estimating the Due Date. That guidance also explains when an ultrasound scan should change the date.",
      ],
    },
  ],
  faqs: [
    {
      q: "How is the due date calculated?",
      a: "The calculator counts 280 days, or 40 weeks, from the start of the pregnancy. With a last period it adds 280 days to the first day of that period. With a conception date it adds 266 days.",
    },
    {
      q: "Why is the pregnancy counted from my last period and not from conception?",
      a: "Most people know the date of their last period but not the day of conception. Counting from the period gives a common starting point, so conception is usually about two weeks later and the baby has grown for about 38 weeks at the due date.",
    },
    {
      q: "What if my cycle is not 28 days?",
      a: "Change the cycle length box. The date moves by the difference from 28 days. If your cycles vary a lot, a dating scan gives a more reliable start point, so try the Scan tab.",
    },
    {
      q: "Why is my doctor's due date different from this one?",
      a: "A dating scan can show that the pregnancy started earlier or later than the last period suggests, and the care team then moves the date. Follow the date your doctor or midwife gives you.",
    },
    {
      q: "What does 12 weeks 3 days mean, and is that week 12 or 13?",
      a: "It means 12 weeks are finished and 3 days of the next week have passed, so you are in your 13th week. The result shows both forms so that you can match what you hear elsewhere.",
    },
    {
      q: "Will my baby arrive on the due date?",
      a: "Few babies arrive on the exact day. The date is a middle point of a longer window, so many arrive a little before or after it.",
    },
    {
      q: "How does the IVF option work?",
      a: "Enter the transfer date and choose the embryo age, 3, 5 or 6 days. The calculator counts 266 days from conception, which is the transfer date minus the embryo age. Your clinic may give its own date, and that one counts.",
    },
    {
      q: "Is anything uploaded or saved?",
      a: "No. All the working happens in your browser. Only the tab you picked, the embryo age and one tick box are saved on your device. The dates are never stored.",
    },
    {
      q: "Does it show fertile days or work for twins?",
      a: "No. It does not predict ovulation or fertile days, and it does not adjust dates for twins or more. Your care team decides how those pregnancies are dated.",
    },
  ],
  features: [
    "Four ways to count: last period, conception date, IVF transfer or scan",
    "Cycle length option for last-period dating",
    "Shows today's week and days, and the trimester",
    "Days left until the due date, or days past it",
    "Key dates from 8 to 37 weeks",
    "Week-by-week date list for weeks 1 to 42",
    "Calendar file download with optional key dates",
    "Copy any row or the whole summary",
    "Dates are never saved or uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "age-calculator",
    "time-zone-converter",
    "date-calculator",
    "sleep-cycle-calculator",
    "bmi-calculator",
    "hijri-date-converter",
  ],
  datePublished: "2026-12-25",
  dateModified: "2027-01-02",
};
export default dueDateCalculatorTool;
