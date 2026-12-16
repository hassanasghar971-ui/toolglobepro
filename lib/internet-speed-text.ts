export const T = {
  tabsAria: "Choose a part of the calculator",
  tabNames: {
    speed: "Speed needed",
    data: "Monthly data",
    typical: "Typical speeds",
  } as Record<string, string>,
  savedNone: "Your numbers are saved in this browser only.",
  savedAt: (t: string) => "Numbers saved in this browser at " + t,
  loadExample: "Load example",
  exampleDone:
    "Example loaded: a busy household of 3 browsing, music, 2 HD videos, one 4K video, a video call and a game.",
  exampleHint: "Load example fills in a busy family home and a 500 GB limit.",

  actNames: {
    browse: "Web browsing and social media",
    music: "Music streaming",
    sd: "Video, standard quality",
    hd: "Video, HD",
    uhd: "Video, 4K",
    call: "Video calls",
    game: "Online gaming",
    backup: "Cloud backup or big uploads",
  } as Record<string, string>,
  actHints: {
    browse: "Pages, feeds, messages and short clips.",
    music: "Songs and podcasts.",
    sd: "Older shows or small screens.",
    hd: "Most TV shows and films on a phone, tablet or TV.",
    uhd: "Ultra-high-definition video on a big screen.",
    call: "Work meetings and family calls. They use upload too.",
    game: "Playing online. Game downloads are not counted.",
    backup: "Photos or files going up to online storage.",
  } as Record<string, string>,

  householdTitle: "What is online at the same time?",
  householdHelpSpeed:
    "For each activity, enter how many people or devices do it at the same time on your busiest evening. Leave 0 for things you do not do.",
  householdHelpData:
    "Enter how many people or devices do each activity, and for how many hours per day each of them does it.",
  countLabel: "How many at once",
  hoursLabel: "Hours per day each",

  roomTitle: "Room to spare",
  roomHelp:
    "Homes rarely run at exactly the planned speed. These two numbers are yours to change.",
  headroomLabel: "Extra room for busy moments (%)",
  effLabel: "Real speed as a share of the advertised speed (%)",
  effHelp:
    "Real speeds are often below the advertised number. Replace 80 with a share you have seen yourself.",

  monthTitle: "Your month",
  monthHelp:
    "Optional: enter your provider's monthly data limit to see how much of it this use would take.",
  daysLabel: "Days per month",
  limitLabel: "Monthly data limit in GB (optional)",

  typicalTitle: "Typical speeds and data per hour",
  typicalHelp:
    "These are rough, typical figures, not measurements. Replace any of them with numbers from your own service or your own tests. Both other tabs use them.",
  downLabel: "Download (Mbps)",
  upLabel: "Upload (Mbps)",
  gbLabel: "Data per hour (GB)",
  restoreTypical: "Restore typical values",
  restored: "Typical values restored. Undo brings your edits back.",

  fieldNames: {
    count: "How many at once",
    hours: "Hours per day",
    down: "Download Mbps",
    up: "Upload Mbps",
    gb: "Data per hour",
    headroom: "Extra room",
    eff: "Real share of advertised",
    days: "Days per month",
    limit: "Monthly limit",
  } as Record<string, string>,
  badTitle: "Some numbers cannot be used yet",
  badField: (
    label: string,
    who: string,
    min: string,
    max: string,
    whole: boolean,
  ) =>
    label +
    (who ? " for " + who : "") +
    ": use " +
    (whole ? "a whole number" : "digits with one optional dot (no commas)") +
    " from " +
    min +
    " to " +
    max +
    ".",

  resultTitle: "Result",
  resultNone: "Enter a number above 0 for at least one activity to see a result.",
  resultBlocked: "Fix the highlighted numbers above to see a result.",
  rowRecDown: "Suggested download speed",
  rowRecUp: "Suggested upload speed",
  rowAdvDown: "Advertised download speed to look for",
  rowAdvUp: "Advertised upload speed to look for",
  rowPlan: "Nearest example plan size",
  rowPeakDown: "Download in use at the busiest moment",
  rowPeakUp: "Upload in use at the busiest moment",
  planOver: "Above 1000 Mbps. Ask your provider what it offers.",
  planNote:
    "Plan sizes here are common example sizes only. Your provider may sell different ones.",
  mbps: (n: string) => n + " Mbps",
  gb: (n: string) => n + " GB",
  pct: (n: string) => n + "%",
  breakTitle: "Where it goes",
  breakSpeed: (name: string, count: number, down: string, up: string) =>
    name + ": " + count + " at once, " + down + " Mbps down, " + up + " Mbps up",
  breakData: (name: string, gb: string) => name + ": " + gb + " GB per month",
  rowTotal: "Estimated data per month",
  rowPerDay: "About per day",
  rowUsed: "Share of your limit used",
  rowLeft: "Left under your limit",
  rowOver: "Over your limit by",

  howTitle: "How the numbers are worked out",
  how: {
    speed: [
      "Speed in use = for every activity, the number at once times its Mbps, added together.",
      "Suggested speed = speed in use plus your extra room, rounded up to a whole Mbps.",
      "Advertised speed to look for = the suggested speed divided by your real share of advertised, rounded up.",
    ],
    data: [
      "Each activity = how many x hours per day x days x data per hour.",
      "All activities are added together for the month.",
      "Share of limit = the month total divided by your limit.",
    ],
    typical: [
      "Download and upload Mbps feed the Speed needed tab.",
      "Data per hour feeds the Monthly data tab.",
      "Restore typical values puts back the starting figures.",
    ],
  } as Record<string, string[]>,

  saveTitle: "Save, share and back up",
  saveHelp:
    "Your numbers stay in this browser. Use a link or a backup file to move them to another device.",
  shareWarn:
    "A link holds your numbers in plain text. Anyone who has the link can read them.",
  copyLink: "Copy link",
  linkCopied: "Link copied. It opens this page with your numbers filled in.",
  linkFail: "The link could not be made. Refresh the page and try again.",
  shareLink: "Share link",
  shareTitle: "Internet speed needs",
  backup: "Download backup",
  backupDone: "Backup download started: internet-speed-needs-backup.json",
  backupFail: "The backup file could not be made. Refresh the page and try again.",
  restore: "Restore backup",
  restoreDone: "Backup restored. Undo brings back the numbers you had before.",
  restoreBad:
    "That file is not a backup from this tool. Pick the internet-speed-needs-backup.json file you downloaded earlier.",
  restoreBig: "That file is too big to be a backup from this tool.",
  restoreRead:
    "The file could not be read. Pick it again, or refresh the page and try once more.",
  openedLink:
    "Opened from a shared link. Undo brings back the numbers you had before.",
  linkBad: "The shared link could not be read, so your saved numbers were used.",

  undo: "Undo",
  undone: "Done. Tap Undo again to go forward again.",
  nothingUndo: "Nothing to undo yet.",

  headSpeed: (d: string, u: string) =>
    "Suggested: " + d + " Mbps down, " + u + " Mbps up",
  headData: (g: string) => "About " + g + " GB per month",
  headTypical: "Typical speeds (editable)",
  headEmpty: "Add an activity to see a result",
  headBad: "Fix the highlighted numbers",

  copy: "Copy",
  copyResult: "Copy result",
  copyAll: "Copy all",
  copied: "Copied.",
  copyFail: "Copy was not possible here. Select the text and copy it by hand.",
  reset: "Reset",
  resetSure: "Tap again to reset",
  tapAgain: "Tap Reset again within 5 seconds to clear your numbers.",
  resetDone: "Numbers reset. Undo brings them back.",
  refreshPage: "Refresh page",

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It plans a connection; it does not test one. Your real speed depends on your provider, router, Wi-Fi, distance and the time of day.",
    "The typical speeds and data-per-hour figures are rough ballparks, not measurements. Edit them on the Typical speeds tab.",
    "Video and calls adjust to the connection, so real use can be lower or higher than the figures used here.",
    "Download and upload are counted separately, because many plans give much less upload than download.",
    "Plan sizes are common example sizes. The tool does not know your provider's plans, prices or fair-use rules.",
    "Your provider's own meter is the one that counts for a data limit. Treat the monthly figure as an estimate.",
    "Nothing here is a promise that a plan will work well for your home.",
  ],
  privacy:
    "Nothing is uploaded. The calculation runs on your device, and your numbers are saved in this browser only.",
};
