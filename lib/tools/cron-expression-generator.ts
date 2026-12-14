export const cronExpressionGeneratorTool = {
  slug: "cron-expression-generator",
  name: "Cron Expression Generator and Explainer",
  h1: "Cron Expression Generator: Explain, Build and Test Cron Schedules",
  tagline: "Turn a cron expression into plain English, see its next run times, or build a schedule from a few choices.",
  metaTitle: "Free Cron Expression Generator, No Sign-Up",
  metaDescription:
    "Free online cron expression generator and explainer. See the next run times, build a schedule, and copy crontab or GitHub Actions code. No sign-up.",
  category: "developer-tools",
  icon: "clock",
  keywords: [
    "cron expression generator",
    "cron expression explainer",
    "crontab generator",
    "cron next run time",
    "cron schedule builder",
    "cron every 5 minutes",
    "github actions cron",
    "cron expression to human readable",
  ],
  intro:
    "Paste any cron expression and read what it means in plain English, then check the exact times it will run next. Or skip the syntax and build a schedule from a few simple choices, then copy it as a crontab line, a GitHub Actions schedule or a Kubernetes CronJob. It is free forever, needs no sign-up, and works entirely in your browser, so your schedules and commands are never uploaded.",
  howTo: [
    "Type or paste a cron expression into the box, or tap a quick example such as Weekdays at 9:00.",
    "Read the plain-English sentence and the field-by-field breakdown to confirm it says what you meant.",
    "Choose UTC or your device time zone and check the next run times. Pick a start date to test a schedule for a future day.",
    "No expression yet? Open the Builder tab, choose how often the job should run, and fill in the time.",
    "Copy the expression, or copy the ready-made crontab, GitHub Actions or Kubernetes snippet.",
  ],
  sections: [
    {
      heading: "What a cron expression is",
      paragraphs: [
        "Cron is the scheduler built into Linux and Unix systems, and its five-field schedule format is now used almost everywhere: servers, CI pipelines, cloud functions, backup scripts and container platforms. A cron expression is a short line such as 30 9 * * 1-5 that tells the scheduler when to run a job.",
        "The format is compact, which is also why it is easy to get wrong. One misplaced star can turn a nightly job into one that runs every minute. This tool reads the expression back to you in words, so you can catch that before it reaches production.",
      ],
    },
    {
      heading: "How to read the five fields",
      paragraphs: [
        "From left to right the fields are minute, hour, day of month, month and day of week. A star means any value, a comma makes a list, a dash makes a range, and a slash makes a step. So */15 in the minute field means every 15 minutes, and 1-5 in the day of week field means Monday to Friday.",
        "Names work too: JAN to DEC for months and SUN to SAT for days, and the shortcuts @hourly, @daily, @weekly, @monthly and @yearly are understood. Sunday can be written as 0 or 7.",
      ],
    },
    {
      heading: "Common schedules you can copy",
      paragraphs: [
        "Every 5 minutes is */5 * * * *. Every hour on the hour is 0 * * * *. Every day at 9:00 is 0 9 * * *. Weekdays at 9:00 is 0 9 * * 1-5. The first day of every month at midnight is 0 0 1 * *, and every 6 hours is 0 */6 * * *. The quick examples above load each of these in one tap.",
      ],
    },
    {
      heading: "Why a job runs at a surprising time",
      paragraphs: [
        "Three things catch people out. First, when both day of month and day of week are set, standard cron runs on days that match either one, so 0 12 13 * 5 fires on every 13th and on every Friday. Second, the time zone: servers and GitHub Actions often use UTC, not your local time. Third, steps that do not divide evenly: */7 in the minute field runs at 0, 7, 14 and so on up to 56, then starts again at 0, so one gap is only 4 minutes.",
        "The tool warns you about all three and shows real run times, so you can see the surprise before it happens.",
      ],
    },
    {
      heading: "What this tool does and does not do",
      paragraphs: [
        "It explains, builds and previews schedules. It does not run your job, connect to a server or check that your command works. It reads the standard five-field format only, so Quartz and Spring style expressions with seconds, a year, or the symbols ?, L, W and # are not supported. Your last expression and options are remembered in this browser only.",
      ],
    },
  ],
  faqs: [
    {
      q: "What does */5 * * * * mean?",
      a: "It means run every 5 minutes: at minute 0, 5, 10 and so on, every hour of every day. The slash sets the step, and the star in the other fields means any value.",
    },
    {
      q: "What is the order of the five cron fields?",
      a: "Minute, hour, day of month, month, day of week. Minutes go from 0 to 59, hours from 0 to 23, days of the month from 1 to 31, months from 1 to 12 and days of the week from 0 to 6, where 0 and 7 both mean Sunday.",
    },
    {
      q: "How do I run a cron job every weekday at 9 AM?",
      a: "Use 0 9 * * 1-5. That is minute 0, hour 9, any day of the month, any month, Monday to Friday. Remember the time zone of the machine that runs it.",
    },
    {
      q: "Why does my job run on the 13th and on Fridays?",
      a: "Standard cron treats day of month and day of week as an either-or pair when both are restricted. 0 12 13 * 5 means the 13th of any month or any Friday. If you need both at once, schedule the job daily and check the date inside your script.",
    },
    {
      q: "Does cron use my local time or UTC?",
      a: "It uses the time zone of the machine or service that runs it. Many servers and GitHub Actions use UTC. This page can show the next runs in your device time zone or in UTC, so you can compare both.",
    },
    {
      q: "Can I use seconds, question marks, L or # in the expression?",
      a: "Not here. Those belong to Quartz and Spring style cron. This tool reads the classic five-field format used by crontab, GitHub Actions and Kubernetes, and tells you clearly when it meets something else.",
    },
    {
      q: "What time zone does GitHub Actions use for schedules?",
      a: "UTC. A schedule can also start a few minutes late when GitHub is busy, and it does not run more often than every 5 minutes.",
    },
    {
      q: "Is this cron tool free, and is my expression uploaded?",
      a: "It is free forever with no sign-up and no watermark. Everything is worked out in your browser, nothing is sent to a server, and the only thing saved is your last settings, in this browser.",
    },
    {
      q: "Why does */7 in the minutes field give uneven gaps?",
      a: "Because 7 does not divide 60. The job runs at minute 0, 7, 14 and so on up to 56, then the count restarts at minute 0 of the next hour, leaving a gap of only 4 minutes. Steps like 5, 10, 15 and 30 divide 60 evenly and stay regular.",
    },
  ],
  features: [
    "Plain-English explanation of any 5-field cron expression",
    "Field-by-field breakdown with the exact values",
    "Next 5, 10 or 20 run times in UTC or your time zone",
    "Optional start date to test future schedules",
    "Builder for minutes, hours, daily, weekly, monthly and yearly jobs",
    "Twelve quick examples and a syntax cheat sheet",
    "Ready-to-paste crontab, GitHub Actions and Kubernetes snippets",
    "Warnings for the either-or rule and uneven steps",
    "Copy, download, share, paste and reset, with settings kept in your browser",
  ],
  schemaType: "WebApplication",
  related: [
    "timestamp-converter",
    "time-zone-converter",
    "json-formatter",
    "regex-tester",
    "jwt-decoder",
    "text-diff-checker",
  ],
  datePublished: "2026-12-18",
  dateModified: "2026-12-18",
};

export default cronExpressionGeneratorTool;
